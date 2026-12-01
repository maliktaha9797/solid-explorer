// Practice: the student finds the right-angled triangle themselves. Pure functions and the words
// the practice tab uses: no `three`, no DOM.
//
// How it goes. The app asks for one length of the solid, the "target" (the longest side of a
// right-angled triangle). The student picks three lengths on the model, and the app checks that
// they close into a triangle with a right angle that has the target as its longest side. Any such
// triangle counts, whether or not the Triangles tab lists it. Then the student works the length
// out, and the app checks the number.
//
// The practice state (state.practice) is null when practice is off, or
//   { order, pos, stage, tri, solved, tries, hints, note }
//   order   the keys of the questions, shuffled once
//   pos     which one is being asked
//   stage   'find' (find the triangle), 'answer' (work out the length) or 'done' (shown)
//   tri     the three corners of the triangle the student found, [P, Q, R] with the right angle at Q
//   solved  how many were answered correctly, tries and hints: counts for the current question
//   note    the last message, as { code, ...details }, so it follows renamed corners
import { edgeKey } from './geometry/diagonals.js';
import { distance } from './geometry/solver.js';
import { fmt } from './format.js';

// An answer is right if it is within this of the length (two decimal places).
export const ANSWER_TOLERANCE = 0.01;
// ...and "nearly" if it is within this fraction of it (probably a rounding slip, even to a whole number).
export const NEARLY = 0.03;
// A square corner, to within the rounding of the sums: a² + b² = c² to this fraction of c².
const RIGHT_ANGLE_EPS = 1e-9;

// The keys of the three lines of a stored triangle: [PQ, QR, PR], that is [adjacent, opposite,
// longest side], because the right angle is at Q and the angle of interest at P.
export const sidesOf = (tri) => {
  const [P, Q, R] = tri.pts;
  return [edgeKey(P, Q), edgeKey(Q, R), edgeKey(P, R)];
};

// The lines the solid is defined by or already labels with a length. They are not questions,
// because the answer is on the screen. `mode` is the Define by mode in use (its `extra` lines
// carry an entered length too).
export function givenKeys(built, mode) {
  const keys = new Set((built.dims || []).map(([a, b]) => edgeKey(a, b)));
  ((mode && mode.extra) || []).forEach(([a, b]) => keys.add(edgeKey(a, b)));
  return keys;
}

// One question for each longest side of a stored triangle that is not given.
// { key, from, to, triIdxs, expected, legs }: `from` and `to` are the ends of the line, the
// triIdxs are the stored triangles it is the longest side of (the first one is used for hints), and
// `legs` are the two short sides of the first one, for spotting a slip in the answer.
export function questionsFor(built, mode) {
  const given = givenKeys(built, mode);
  const found = new Map();
  built.tris.forEach((tri, i) => {
    const [P, , R] = tri.pts;
    const key = edgeKey(P, R);
    if (given.has(key)) return;
    if (!found.has(key)) {
      const [P2, Q2, R2] = tri.pts.map((n) => built.verts[n]);
      found.set(key, {
        key,
        from: P,
        to: R,
        triIdxs: [],
        expected: distance(P2, R2),
        legs: [distance(P2, Q2), distance(Q2, R2)],
      });
    }
    found.get(key).triIdxs.push(i);
  });
  return [...found.values()];
}

// The three vertices of three lines that join up into a triangle, or null.
function cornersOf(keys) {
  const count = new Map();
  keys.forEach((k) => k.split('').forEach((v) => count.set(v, (count.get(v) || 0) + 1)));
  return count.size === 3 && [...count.values()].every((n) => n === 2) ? [...count.keys()] : null;
}

// The corner of three corners that has a right angle, or null.
function rightCorner(verts, corners) {
  for (const V of corners) {
    const [X, Y] = corners.filter((c) => c !== V);
    const a = distance(verts[V], verts[X]) ** 2,
      b = distance(verts[V], verts[Y]) ** 2,
      c = distance(verts[X], verts[Y]) ** 2;
    if (Math.abs(a + b - c) <= RIGHT_ANGLE_EPS * Math.max(1, c)) return V;
  }
  return null;
}

// Check the lines the student has picked (a Set of keys) against the question.
//   { status: 'none' }
//   { status: 'few', count } | { status: 'many', count }
//   { status: 'not-closed' }                  three lines that do not join up into a triangle
//   { status: 'no-right-angle' }
//   { status: 'right', pts }                  a right angle, and the target is the longest side
//   { status: 'short-side', pts, right }      a right angle, but the target is a short side
//   { status: 'other', pts, right }           a right angle, but the target is not in it
// `pts` is [P, Q, R] with the right angle at Q, and P and R the ends of the target (or, for the
// other two, the corners in the order found).
export function checkPick(built, question, picked) {
  const n = picked.size;
  if (n === 0) return { status: 'none' };
  if (n < 3) return { status: 'few', count: n };
  if (n > 3) return { status: 'many', count: n };
  const corners = cornersOf([...picked]);
  if (!corners) return { status: 'not-closed' };
  const Q = rightCorner(built.verts, corners);
  if (!Q) return { status: 'no-right-angle' };
  const [X, Y] = corners.filter((c) => c !== Q);
  if (edgeKey(X, Y) === question.key) {
    // keep the target's own order: from is the corner the angle of interest is at
    return { status: 'right', pts: [question.from, Q, question.to] };
  }
  return {
    status: picked.has(question.key) ? 'short-side' : 'other',
    pts: [X, Q, Y],
    right: Q,
  };
}

// Check a typed answer. `question` has `expected` and `legs`. The text may use a comma for the point.
//   { status: 'empty' | 'not-a-number' | 'right' | 'nearly' | 'squared' | 'added' | 'wrong' }
export function checkAnswer(question, text) {
  const t = String(text ?? '')
    .trim()
    .replace(',', '.');
  if (!t) return { status: 'empty' };
  const v = Number(t);
  if (!Number.isFinite(v)) return { status: 'not-a-number' };
  const { expected, legs } = question;
  const near = (a, b) => Math.abs(a - b) <= ANSWER_TOLERANCE + 1e-9;
  if (near(v, expected)) return { status: 'right' };
  if (near(v, expected * expected)) return { status: 'squared' };
  if (near(v, legs[0] + legs[1])) return { status: 'added' };
  if (Math.abs(v - expected) <= NEARLY * Math.max(1, expected)) return { status: 'nearly' };
  return { status: 'wrong' };
}

// Three steps of help for finding the triangle. The text has [AB] tokens, like triangle notes.
//   level 1: a nudge. level 2: two sides picked for the student. level 3: the whole triangle.
// { text, select: [keys to pick], pts }: `select` and `pts` are only there from level 2 and 3.
export function hintFor(built, question, level) {
  const tri = built.tris[question.triIdxs[0]];
  const [adj, , hyp] = sidesOf(tri);
  const [P, Q, R] = tri.pts;
  if (level <= 1) {
    return {
      text: `[${question.key}] is the longest side of the triangle you need. Look for a corner with a right angle. [${question.key}] is the side opposite it.`,
    };
  }
  if (level === 2) {
    return {
      text: `I have picked two sides for you: [${hyp}] and [${adj}]. Pick the third side, which joins them up.`,
      select: [hyp, adj],
    };
  }
  return {
    text: `The triangle is [${P}${Q}${R}], with the right angle at [${Q}].`,
    select: sidesOf(tri),
    pts: [P, Q, R],
  };
}

// ---------- The practice state ----------

// Fisher-Yates, with the random numbers passed in so a test can fix them.
export function shuffle(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function startPractice(questions, rng = Math.random) {
  return {
    order: shuffle(
      questions.map((q) => q.key),
      rng,
    ),
    pos: 0,
    stage: 'find',
    tri: null,
    solved: 0,
    tries: 0,
    hints: 0,
    note: null,
  };
}

export const currentQuestion = (practice, questions) =>
  (practice && questions.find((q) => q.key === practice.order[practice.pos])) || null;

// While a question is open, its length must not show anywhere.
export const maskedKey = (s) =>
  s.practice && s.practice.stage !== 'done' ? s.practice.order[s.practice.pos] : null;
export const practiceHides = (s) => !!s.practice && s.practice.stage !== 'done';

// The triangle the Working tab and the model show: the one picked from the Triangles tab, or the
// one the student found in practice.
export function activeTriangle(s, built) {
  if (s.triIdx >= 0 && built.tris[s.triIdx]) return built.tris[s.triIdx];
  if (s.practice && s.practice.tri) return { pts: s.practice.tri, title: '', note: '' };
  return null;
}

// ---------- Words ----------
// British English, short sentences, no dashes, letters in [brackets] so renamed corners follow.

export const TEXT = {
  intro:
    'Can you spot the right-angled triangle yourself? You will be asked for one length. Pick the three sides of a triangle that will give it to you, then work it out.',
  introNote:
    'While a question is open, its length shows as ? everywhere, and the Triangles tab is hidden.',
  noQuestions:
    'There is nothing to ask for this solid at these sizes, because every length that needs a triangle is already given. Choose another way to define it, or another shape.',
  allDone:
    'You have done every question for this solid. Choose another shape, or change the sizes, to practise more.',
  question: (key) => `Find the length of [${key}].`,
  findTitle: 'Find the triangle',
  findHelp: (key) =>
    `Click or tap three lengths on the model that make a right-angled triangle with [${key}] as its longest side. You can also use the Lengths tab.`,
  workTitle: (key) => `Work out [${key}]`,
  pick: {
    none: 'Pick three sides.',
    few: (n) => `Pick three sides. You have picked ${n}.`,
    many: (n) => `That is ${n} sides. Pick just three.`,
    'not-closed':
      'Those three lines do not make a triangle. The three sides must join up at three corners.',
    'no-right-angle': 'That triangle has no right angle. A right angle is a square corner.',
    other: (key, right) =>
      `That triangle has a right angle at [${right}], but [${key}] is not in it. Find a triangle with [${key}] in it.`,
    'short-side': (key) =>
      `[${key}] is a short side of that triangle. Look for a right-angled triangle where [${key}] is the longest side.`,
    right: (pts, key) =>
      `Yes. Triangle [${pts.join('')}] has a right angle at [${pts[1]}], and [${key}] is its longest side.`,
  },
  answer: {
    empty: 'Type your answer as a number.',
    'not-a-number': 'That is not a number. Type it like 10.25.',
    nearly: 'Nearly. Check your rounding. Give it to two decimal places.',
    squared: (key) => `That is [${key}] squared. Take the square root to get [${key}].`,
    added:
      'Do not add the two short sides. Square each one, add the squares, then take the square root.',
    wrong: 'Not yet. Check the numbers you squared and added.',
    right: (key, expected, unit) => `Correct. [${key}] = ${fmt(expected)} ${unit}.`,
    shown: (key, expected, unit) => `[${key}] = ${fmt(expected)} ${unit}. The working is below.`,
  },
};

// The message for a note code, with its details. Returns text with [AB] tokens.
export function noteText(note, question, unit) {
  if (!note) return '';
  const key = question ? question.key : '';
  switch (note.code) {
    case 'pick':
      return note.status === 'few' || note.status === 'many'
        ? TEXT.pick[note.status](note.count)
        : note.status === 'other'
          ? TEXT.pick.other(key, note.right)
          : note.status === 'short-side'
            ? TEXT.pick['short-side'](key)
            : note.status === 'right'
              ? TEXT.pick.right(note.pts, key)
              : TEXT.pick[note.status];
    case 'answer':
      return note.status === 'squared'
        ? TEXT.answer.squared(key)
        : note.status === 'right'
          ? TEXT.answer.right(key, question.expected, unit)
          : TEXT.answer[note.status];
    case 'shown':
      return TEXT.answer.shown(key, question.expected, unit);
    case 'hint':
      return note.text;
    default:
      return '';
  }
}
