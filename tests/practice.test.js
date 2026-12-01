// Practice: the questions, the checks and the words. Pure functions, so no browser is needed.
import { describe, expect, it } from 'vitest';
import { allEdges, diagonals, edgeKey } from '../src/geometry/diagonals.js';
import { distance } from '../src/geometry/solver.js';
import { MODES } from '../src/modes.js';
import {
  ANSWER_TOLERANCE,
  TEXT,
  activeTriangle,
  checkAnswer,
  checkPick,
  currentQuestion,
  givenKeys,
  hintFor,
  maskedKey,
  noteText,
  practiceHides,
  questionsFor,
  shuffle,
  sidesOf,
  startPractice,
} from '../src/practice.js';
import { buildShape } from '../src/shapes/index.js';
import { freshDims } from '../src/ui/dims-model.js';
import { tx } from '../src/format.js';

const make = (shapeKey, modeIdx = 0) => {
  const mode = MODES[shapeKey][modeIdx];
  const built = buildShape(shapeKey, freshDims(mode, null).dimVals);
  return { mode, built, questions: questionsFor(built, mode) };
};
const q = (questions, key) => questions.find((x) => x.key === key);
const pick = (...keys) => new Set(keys);

describe('questionsFor', () => {
  it('asks for each longest side of the default cuboid triangles: AC, AG and AF', () => {
    const { questions } = make('cuboid');
    expect(questions.map((x) => x.key)).toEqual(['AC', 'AG', 'AF']);
  });

  it('AG has two stored triangles, the first of which is used for hints', () => {
    const ag = q(make('cuboid').questions, 'AG');
    expect(ag.triIdxs).toEqual([1, 3]);
    expect([ag.from, ag.to]).toEqual(['A', 'G']);
    expect(ag.expected).toBeCloseTo(Math.sqrt(105), 12);
    expect(ag.legs[0]).toBeCloseTo(Math.sqrt(89), 12);
    expect(ag.legs[1]).toBeCloseTo(4, 12);
  });

  it('never asks for a length the solid is defined by (the space diagonal, when it is given)', () => {
    const { questions, built, mode } = make('cuboid', 1); // Length, width, space diagonal
    expect(questions.map((x) => x.key)).toEqual(['AC', 'AF']);
    expect(givenKeys(built, mode).has('AG')).toBe(true);
  });

  it('asks nothing when every longest side is given', () => {
    for (const [shape, mode] of [
      ['cone', 2],
      ['cone', 3],
      ['cylinder', 2],
    ]) {
      expect(make(shape, mode).questions).toEqual([]);
    }
  });

  it('every shape and mode asks for lines the student can select, and every triangle side can be picked', () => {
    for (const shapeKey of Object.keys(MODES)) {
      MODES[shapeKey].forEach((_, modeIdx) => {
        const { built, questions } = make(shapeKey, modeIdx);
        const selectable = new Set(
          allEdges(built)
            .concat(diagonals(built))
            .map(([a, b]) => edgeKey(a, b)),
        );
        for (const tri of built.tris)
          sidesOf(tri).forEach((k) => expect(selectable.has(k), `${shapeKey} ${k}`).toBe(true));
        for (const question of questions) {
          expect(selectable.has(question.key), `${shapeKey} ${question.key}`).toBe(true);
          expect(question.expected).toBeGreaterThan(0);
          const tri = built.tris[question.triIdxs[0]];
          expect(edgeKey(tri.pts[0], tri.pts[2])).toBe(question.key);
        }
      });
    }
  });

  it('asks the same questions about renamed corners (the keys are the original letters)', () => {
    expect(make('cuboid').questions.map((x) => x.key)).toEqual(['AC', 'AG', 'AF']);
  });
});

describe('checkPick, for "find the length of AG" on the default cuboid', () => {
  const { built, questions } = make('cuboid');
  const ag = q(questions, 'AG');

  it('says how many sides are picked', () => {
    expect(checkPick(built, ag, pick())).toEqual({ status: 'none' });
    expect(checkPick(built, ag, pick('AC', 'CG'))).toEqual({ status: 'few', count: 2 });
    expect(checkPick(built, ag, pick('AC', 'CG', 'AG', 'AB'))).toEqual({
      status: 'many',
      count: 4,
    });
  });

  it('accepts either stored triangle with AG as its longest side, in the order A, right angle, G', () => {
    expect(checkPick(built, ag, pick('AC', 'CG', 'AG'))).toEqual({
      status: 'right',
      pts: ['A', 'C', 'G'],
    });
    expect(checkPick(built, ag, pick('AF', 'FG', 'AG'))).toEqual({
      status: 'right',
      pts: ['A', 'F', 'G'],
    });
  });

  it('also accepts a right-angled triangle the Triangles tab does not list, such as ABG', () => {
    expect(built.tris.some((t) => t.pts.join('') === 'ABG')).toBe(false);
    expect(checkPick(built, ag, pick('AB', 'BG', 'AG'))).toEqual({
      status: 'right',
      pts: ['A', 'B', 'G'],
    });
  });

  it('does not mind the order the sides were picked in', () => {
    expect(checkPick(built, ag, pick('AG', 'AC', 'CG')).status).toBe('right');
    expect(checkPick(built, ag, pick('CG', 'AG', 'AC')).status).toBe('right');
  });

  it('three lines that do not join up are not a triangle', () => {
    expect(checkPick(built, ag, pick('AB', 'BC', 'CG')).status).toBe('not-closed');
    expect(checkPick(built, ag, pick('AB', 'CD', 'EF')).status).toBe('not-closed');
  });

  it('a triangle with no right angle is turned down', () => {
    expect(checkPick(built, ag, pick('AC', 'CF', 'AF')).status).toBe('no-right-angle');
  });

  it('a right-angled triangle without AG in it', () => {
    expect(checkPick(built, ag, pick('AB', 'BC', 'AC'))).toMatchObject({
      status: 'other',
      right: 'B',
    });
    expect(checkPick(built, ag, pick('BC', 'CG', 'BG'))).toMatchObject({
      status: 'other',
      right: 'C',
    });
  });

  it('a right-angled triangle where AG is a short side', () => {
    // AG, G and another corner: A-G-X with a right angle at G... none exists, so use AC as the target
    const ac = q(questions, 'AC');
    expect(checkPick(built, ac, pick('AC', 'CG', 'AG'))).toMatchObject({
      status: 'short-side',
      right: 'C',
    });
  });
});

describe('checkPick on other solids', () => {
  it('the cone: the slant edge is the longest side of the one triangle', () => {
    const { built, questions } = make('cone');
    const slant = questions[0];
    expect(slant.key).toBe('PV');
    const [adj, opp, hyp] = sidesOf(built.tris[0]);
    expect(checkPick(built, slant, pick(adj, opp, hyp)).status).toBe('right');
    expect(checkPick(built, slant, pick(adj, opp)).status).toBe('few');
  });

  it('the square pyramid: every question can be answered by its stored triangle', () => {
    const { built, questions } = make('sqpyramid');
    for (const question of questions) {
      const tri = built.tris[question.triIdxs[0]];
      expect(checkPick(built, question, new Set(sidesOf(tri))).status, question.key).toBe('right');
    }
  });

  it('every question of every shape and mode is answered by its first stored triangle', () => {
    for (const shapeKey of Object.keys(MODES)) {
      MODES[shapeKey].forEach((_, modeIdx) => {
        const { built, questions } = make(shapeKey, modeIdx);
        for (const question of questions) {
          for (const i of question.triIdxs) {
            const res = checkPick(built, question, new Set(sidesOf(built.tris[i])));
            expect(res.status, `${shapeKey}#${modeIdx} ${question.key} via ${i}`).toBe('right');
            expect(res.pts[1]).toBe(built.tris[i].pts[1]); // the right angle is where the triangle says
          }
        }
      });
    }
  });
});

describe('checkAnswer', () => {
  const { questions } = make('cuboid');
  const ag = q(questions, 'AG'); // 10.247
  const ans = (t) => checkAnswer(ag, t).status;

  it('accepts the length to two decimal places, with a point or a comma', () => {
    expect(ans('10.25')).toBe('right');
    expect(ans('10.247')).toBe('right');
    expect(ans(' 10,25 ')).toBe('right');
    expect(ans('10.24')).toBe('right');
    expect(ans(String(Math.sqrt(105) + ANSWER_TOLERANCE * 0.9))).toBe('right');
    expect(ans(String(Math.sqrt(105) + ANSWER_TOLERANCE * 1.5))).toBe('nearly');
  });

  it('says nearly for a rounding slip', () => {
    expect(ans('10.2')).toBe('nearly');
    expect(ans('10.3')).toBe('nearly');
    expect(ans('10')).toBe('nearly');
  });

  it('spots the two usual slips: forgetting the square root, and adding the short sides', () => {
    expect(ans('105')).toBe('squared');
    expect(ans('13.43')).toBe('added'); // 9.43 + 4
  });

  it('says wrong, empty and not a number', () => {
    expect(ans('3')).toBe('wrong');
    expect(ans('')).toBe('empty');
    expect(ans('   ')).toBe('empty');
    expect(ans('ten')).toBe('not-a-number');
    expect(ans('10.25 cm')).toBe('not-a-number');
    expect(checkAnswer(ag, undefined).status).toBe('empty');
  });
});

describe('hintFor', () => {
  const { built, questions } = make('cuboid');
  const ag = q(questions, 'AG');

  it('level 1 is only a nudge', () => {
    const h = hintFor(built, ag, 1);
    expect(h.text).toContain('[AG]');
    expect(h.select).toBeUndefined();
  });

  it('level 2 picks two sides, the longest and one short one', () => {
    const h = hintFor(built, ag, 2);
    expect(h.select).toEqual(['AG', 'AC']);
    expect(h.text).toContain('[AG]');
  });

  it('level 3 picks all three sides and gives the triangle', () => {
    const h = hintFor(built, ag, 3);
    expect(h.select.sort()).toEqual(['AC', 'AG', 'CG']);
    expect(h.pts).toEqual(['A', 'C', 'G']);
    expect(checkPick(built, ag, new Set(h.select)).status).toBe('right');
  });
});

describe('the practice state', () => {
  const { built, questions } = make('cuboid');

  it('shuffle keeps every item once, and follows the random numbers it is given', () => {
    const rng = () => 0;
    expect(shuffle(['a', 'b', 'c', 'd'], rng)).toEqual(['b', 'c', 'd', 'a']);
    expect([...shuffle(['a', 'b', 'c', 'd', 'e'])].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    const list = ['a', 'b'];
    shuffle(list);
    expect(list).toEqual(['a', 'b']); // the input is left alone
  });

  it('starts at the first question, in the find stage, with nothing found', () => {
    const p = startPractice(questions, () => 0.5);
    expect(p).toMatchObject({
      pos: 0,
      stage: 'find',
      tri: null,
      solved: 0,
      tries: 0,
      hints: 0,
      note: null,
    });
    expect([...p.order].sort()).toEqual(['AC', 'AF', 'AG']);
    expect(currentQuestion(p, questions).key).toBe(p.order[0]);
    expect(currentQuestion(null, questions)).toBeNull();
    expect(currentQuestion({ ...p, order: ['ZZ'] }, questions)).toBeNull();
  });

  it('hides the length of the open question everywhere, until it is done', () => {
    const p = startPractice(questions, () => 0.5);
    expect(maskedKey({ practice: p })).toBe(p.order[0]);
    expect(practiceHides({ practice: p })).toBe(true);
    expect(maskedKey({ practice: { ...p, stage: 'answer' } })).toBe(p.order[0]);
    expect(maskedKey({ practice: { ...p, stage: 'done' } })).toBeNull();
    expect(practiceHides({ practice: { ...p, stage: 'done' } })).toBe(false);
    expect(maskedKey({ practice: null })).toBeNull();
    expect(practiceHides({ practice: null })).toBe(false);
  });

  it('shows the triangle picked from the Triangles tab, or else the one found in practice', () => {
    expect(activeTriangle({ triIdx: 1, practice: null }, built)).toBe(built.tris[1]);
    expect(activeTriangle({ triIdx: -1, practice: null }, built)).toBeNull();
    expect(activeTriangle({ triIdx: -1, practice: { tri: ['A', 'B', 'G'] } }, built).pts).toEqual([
      'A',
      'B',
      'G',
    ]);
    expect(activeTriangle({ triIdx: -1, practice: { tri: null } }, built)).toBeNull();
    expect(activeTriangle({ triIdx: 0, practice: { tri: ['A', 'B', 'G'] } }, built)).toBe(
      built.tris[0],
    );
  });
});

describe('the words', () => {
  const { built, questions } = make('cuboid');
  const ag = q(questions, 'AG');
  const all = () => {
    const out = [
      TEXT.intro,
      TEXT.introNote,
      TEXT.noQuestions,
      TEXT.allDone,
      TEXT.question('AG'),
      TEXT.findTitle,
      TEXT.findHelp('AG'),
      TEXT.workTitle('AG'),
    ];
    out.push(
      TEXT.pick.none,
      TEXT.pick.few(2),
      TEXT.pick.many(4),
      TEXT.pick['not-closed'],
      TEXT.pick['no-right-angle'],
    );
    out.push(
      TEXT.pick.other('AG', 'B'),
      TEXT.pick['short-side']('AG'),
      TEXT.pick.right(['A', 'C', 'G'], 'AG'),
    );
    out.push(
      TEXT.answer.empty,
      TEXT.answer['not-a-number'],
      TEXT.answer.nearly,
      TEXT.answer.squared('AG'),
      TEXT.answer.added,
      TEXT.answer.wrong,
    );
    out.push(TEXT.answer.right('AG', 10.247, 'cm'), TEXT.answer.shown('AG', 10.247, 'cm'));
    for (const level of [1, 2, 3]) out.push(hintFor(built, ag, level).text);
    return out;
  };

  it('has no em dash or en dash anywhere', () => {
    for (const text of all()) expect(text).not.toMatch(/[‒-―]/);
  });

  it('uses British spelling', () => {
    for (const text of all())
      expect(text).not.toMatch(/\b(color|center|practice\b(?= makes)|organize|recognize)/i);
  });

  it('is made of full sentences (the two headings aside)', () => {
    for (const text of all()) {
      if ([TEXT.findTitle, TEXT.workTitle('AG')].includes(text)) continue;
      expect(text).toMatch(/[.?]$/);
    }
  });

  it('writes corners as [AB] tokens, so renamed corners follow', () => {
    expect(tx({ A: 'P', G: 'Z' }, TEXT.question('AG'))).toBe('Find the length of PZ.');
    expect(tx({ C: 'M' }, TEXT.pick.right(['A', 'C', 'G'], 'AG'))).toBe(
      'Yes. Triangle AMG has a right angle at M, and AG is its longest side.',
    );
    for (const text of all())
      expect(text.match(/\[/g)?.length ?? 0).toBe(text.match(/\]/g)?.length ?? 0);
  });

  it('gives the length with its unit, rounded as the app rounds', () => {
    expect(TEXT.answer.right('AG', distance([0, 0, 0], [0, 0, Math.sqrt(105)]), 'cm')).toBe(
      'Correct. [AG] = 10.25 cm.',
    );
  });

  it('noteText turns a note into its words', () => {
    expect(noteText(null, ag, 'cm')).toBe('');
    expect(noteText({ code: 'pick', status: 'few', count: 2 }, ag, 'cm')).toBe(
      'Pick three sides. You have picked 2.',
    );
    expect(noteText({ code: 'pick', status: 'other', right: 'B' }, ag, 'cm')).toContain(
      'right angle at [B]',
    );
    expect(noteText({ code: 'pick', status: 'short-side' }, ag, 'cm')).toContain('short side');
    expect(noteText({ code: 'pick', status: 'right', pts: ['A', 'C', 'G'] }, ag, 'cm')).toContain(
      'Triangle [ACG]',
    );
    expect(noteText({ code: 'pick', status: 'no-right-angle' }, ag, 'cm')).toBe(
      TEXT.pick['no-right-angle'],
    );
    expect(noteText({ code: 'answer', status: 'squared' }, ag, 'cm')).toContain('[AG] squared');
    expect(noteText({ code: 'answer', status: 'right' }, ag, 'cm')).toBe(
      'Correct. [AG] = 10.25 cm.',
    );
    expect(noteText({ code: 'answer', status: 'nearly' }, ag, 'cm')).toBe(TEXT.answer.nearly);
    expect(noteText({ code: 'shown' }, ag, 'mm')).toBe('[AG] = 10.25 mm. The working is below.');
    expect(noteText({ code: 'hint', text: 'Look at [AG].' }, ag, 'cm')).toBe('Look at [AG].');
    expect(noteText({ code: 'nothing' }, ag, 'cm')).toBe('');
  });
});
