// Practice tab: the student finds the right-angled triangle, then works the length out.
// The questions, the checks and the words are in practice.js. This module draws the tab, and
// turns the buttons into changes of state.practice (the model, the Lengths and Triangles tabs and
// the hover tooltip read it, and hide the length being asked for).
//
//   1. Start practice: the first question appears ("Find the length of AG").
//   2. Find the triangle: the student picks three lengths on the model or in the Lengths tab, and
//      presses Check. Hint gives two steps of help, Show me gives the triangle.
//   3. Work it out: the triangle is shaded on the model, the worked sheet shows with every answer
//      hidden, and the student types the length and presses Check.
//   4. Done: the working shows in full, and Next question carries on.
//
// State read:    practice, shapeKey, modeIdx, dimVals, hiEdges, renames, unit
// State written: practice, hiEdges, triIdx
import '../styles/panel.css';
import { MODES } from '../modes.js';
import { tx } from '../format.js';
import {
  TEXT,
  checkAnswer,
  checkPick,
  currentQuestion,
  hintFor,
  noteText,
  questionsFor,
  startPractice,
} from '../practice.js';
import { builtFor } from './built.js';
import { sheetHtml } from './sheet.js';
import { watch } from './watch.js';

const $ = (s) => document.querySelector(s);

export function mount(state) {
  const el = $('#practice');
  let lastSolid = null;

  const questionsOf = (s) => questionsFor(builtFor(s), MODES[s.shapeKey][s.modeIdx]);
  const words = (s, text) => tx(s.renames, text);
  const clear = { hiEdges: new Set(), triIdx: -1 };

  // A new solid (another shape or another way of defining it) starts the questions again. New sizes
  // keep them, unless the length being asked for is no longer a question. Returns true if it wrote.
  function sync(s) {
    const solid = `${s.shapeKey}#${s.modeIdx}`;
    const moved = solid !== lastSolid;
    lastSolid = solid;
    if (!s.practice) return false;
    const qs = questionsOf(s);
    if (!moved && currentQuestion(s.practice, qs)) return false;
    state.set({ practice: qs.length ? startPractice(qs) : null, ...clear });
    return true;
  }

  const bubble = (s, kind, text) =>
    text ? `<p class="pnote ${kind}" role="status">${words(s, text)}</p>` : '';

  // The last message, in a box coloured for good news, a hint or a slip.
  const note = (s, p, q) => {
    const n = p.note;
    if (!n) return '';
    const kind =
      n.status === 'right' || n.code === 'shown' ? 'ok' : n.code === 'hint' ? 'info' : 'bad';
    return bubble(s, kind, noteText(n, q, s.unit));
  };

  function introHtml(s) {
    const none = questionsOf(s).length === 0;
    return `<div class="section">
        <h3>Find the triangle yourself</h3>
        <p class="sub" style="margin:0 0 10px">${TEXT.intro}</p>
        ${none ? `<p class="pnote bad">${TEXT.noQuestions}</p>` : `<button class="btn" data-act="start">Start practice</button>`}
        <p class="sub">${TEXT.introNote}</p>
      </div>`;
  }

  function headHtml(p, total) {
    return `<div class="phead">
        <span><b>Question ${p.pos + 1}</b> of ${total}</span>
        <span>Solved ${p.solved}</span>
        <button class="ghost" data-act="end">End practice</button>
      </div>`;
  }

  function render(s) {
    // Keep what is typed in the answer box, and the focus, when the tab is drawn again.
    const typed = el.querySelector('#pAnswer');
    const keep = typed ? { value: typed.value, focus: document.activeElement === typed } : null;

    if (sync(s)) return;
    const p = s.practice;
    if (!p) {
      el.innerHTML = introHtml(s);
      return;
    }
    const built = builtFor(s);
    const qs = questionsOf(s);
    const q = currentQuestion(p, qs);
    const last = p.pos + 1 >= p.order.length;
    let body = `${headHtml(p, p.order.length)}<h3 class="pq">${words(s, TEXT.question(q.key))}</h3>`;

    if (p.stage === 'find') {
      body += `<div class="section">
          <h3>1. ${TEXT.findTitle}</h3>
          <p class="sub" style="margin:0 0 8px">${words(s, TEXT.findHelp(q.key))}</p>
          <p class="pcount">Picked <b>${s.hiEdges.size}</b> of 3</p>
          <div class="row">
            <button class="btn" data-act="check-pick">Check my triangle</button>
            <button class="ghost" data-act="hint"${p.hints >= 2 ? ' disabled' : ''}>Hint</button>
            <button class="ghost" data-act="show">Show me</button>
          </div>
          ${note(s, p, q)}
        </div>`;
    } else if (p.stage === 'answer') {
      // what was found, whichever way (the message about it is replaced by each answer that is tried)
      const found = p.hints >= 3 ? hintFor(built, q, 3).text : TEXT.pick.right(p.tri, q.key);
      body += `<div class="section">
          <h3>1. ${TEXT.findTitle}</h3>
          ${bubble(s, 'ok', found)}
        </div>
        <div class="section">
          <h3>2. ${words(s, TEXT.workTitle(q.key))}</h3>
          <div class="row">
            <label class="plabel" for="pAnswer">${words(s, `[${q.key}] =`)}</label>
            <div class="field pfield"><div class="inwrap"><input id="pAnswer" type="text" inputmode="decimal" autocomplete="off" aria-describedby="pAnswerNote"><span class="unit">${s.unit}</span></div></div>
            <button class="btn" data-act="check-answer">Check</button>
          </div>
          <div id="pAnswerNote">${p.note && p.note.code === 'answer' ? note(s, p, q) : ''}</div>
          <div class="row" style="margin:8px 0 14px"><button class="ghost" data-act="reveal">Show me the answer</button></div>
          ${sheetHtml({ built, tri: { pts: p.tri, note: '' }, renames: s.renames, unit: s.unit, hide: true })}
        </div>`;
    } else {
      body += `<div class="section">
          ${note(s, p, q)}
          <div class="row" style="margin:10px 0 14px">
            ${last ? '' : '<button class="btn" data-act="next">Next question</button>'}
            ${last ? `<button class="btn" data-act="restart">Start again</button>` : ''}
            <button class="ghost" data-act="end">End practice</button>
          </div>
          ${last ? `<p class="sub" style="margin:0 0 14px">${TEXT.allDone}</p>` : ''}
          ${sheetHtml({ built, tri: { pts: p.tri, note: '' }, renames: s.renames, unit: s.unit, hide: false })}
        </div>`;
    }
    el.innerHTML = body;

    const box = el.querySelector('#pAnswer');
    if (box && keep) {
      box.value = keep.value;
      if (keep.focus) box.focus();
    }
  }

  // ---- what the buttons do ----
  const set = (patch) => state.set(patch);

  const actions = {
    start() {
      const qs = questionsOf(state.get());
      if (qs.length) set({ practice: startPractice(qs), ...clear });
    },
    restart() {
      actions.start();
    },
    end() {
      set({ practice: null, ...clear });
    },
    next() {
      const p = state.get().practice;
      set({
        practice: {
          ...p,
          pos: p.pos + 1,
          stage: 'find',
          tri: null,
          tries: 0,
          hints: 0,
          note: null,
        },
        ...clear,
      });
    },
    'check-pick'() {
      const s = state.get();
      const q = currentQuestion(s.practice, questionsOf(s));
      const res = checkPick(builtFor(s), q, s.hiEdges);
      const found = res.status === 'right';
      set({
        practice: {
          ...s.practice,
          stage: found ? 'answer' : 'find',
          tri: found ? res.pts : null,
          note: { code: 'pick', ...res },
        },
      });
    },
    hint() {
      const s = state.get();
      const p = s.practice;
      const q = currentQuestion(p, questionsOf(s));
      const level = Math.min(2, p.hints + 1);
      const h = hintFor(builtFor(s), q, level);
      set({
        practice: { ...p, hints: level, note: { code: 'hint', text: h.text } },
        ...(h.select ? { hiEdges: new Set(h.select) } : {}),
      });
    },
    show() {
      const s = state.get();
      const p = s.practice;
      const q = currentQuestion(p, questionsOf(s));
      const h = hintFor(builtFor(s), q, 3);
      set({
        practice: {
          ...p,
          hints: 3,
          stage: 'answer',
          tri: h.pts,
          note: { code: 'hint', text: h.text },
        },
        hiEdges: new Set(h.select),
      });
    },
    'check-answer'() {
      const s = state.get();
      const p = s.practice;
      const q = currentQuestion(p, questionsOf(s));
      const res = checkAnswer(q, el.querySelector('#pAnswer').value);
      if (res.status === 'right') {
        set({
          practice: { ...p, stage: 'done', solved: p.solved + 1, note: { code: 'answer', ...res } },
        });
      } else {
        set({ practice: { ...p, tries: p.tries + 1, note: { code: 'answer', ...res } } });
      }
    },
    reveal() {
      const p = state.get().practice;
      set({ practice: { ...p, stage: 'done', note: { code: 'shown' } } });
    },
  };

  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (btn && actions[btn.dataset.act]) actions[btn.dataset.act]();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'pAnswer') actions['check-answer']();
  });

  const onState = watch(
    ['practice', 'shapeKey', 'modeIdx', 'dimVals', 'hiEdges', 'renames', 'unit'],
    render,
  );
  onState(state.get());
  state.subscribe(onState);
}
