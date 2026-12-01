// Working tab: the sheet for the selected triangle. The flattened SVG comes from flat-triangle.js.
// Shows the steps a student would write: Pythagoras, then tan inverse for the angle, then a check
// with sin and cos. With Hide answers on, every answer becomes ?, including inside the square
// root and inside tan inverse.
//
// The Hide answers switch itself is bound in ui/panel.js; this module only reads state.toggles.hide.
//
// State read:    shapeKey, dimVals, triIdx, renames, unit, toggles.hide, practice (a question that is
//                open keeps the answers hidden, and the triangle found in practice shows here too)
import '../styles/panel.css';
import { activeTriangle, practiceHides } from '../practice.js';
import { builtFor } from './built.js';
import { sheetHtml } from './sheet.js';
import { watch } from './watch.js';

const $ = (s) => document.querySelector(s);

export function mount(state) {
  function render(s) {
    const el = $('#working');
    const built = builtFor(s);
    const tri = activeTriangle(s, built);
    if (!tri) {
      el.innerHTML = `<div class="empty"><b>No triangle selected</b>Open the Triangles tab and choose one to see the Pythagoras and trigonometry working here.</div>`;
      return;
    }
    el.innerHTML = sheetHtml({
      built,
      tri,
      renames: s.renames,
      unit: s.unit,
      hide: s.toggles.hide || practiceHides(s),
    });
  }

  const onState = watch(
    ['shapeKey', 'dimVals', 'triIdx', 'renames', 'unit', 'toggles', 'practice'],
    render,
  );
  onState(state.get());
  state.subscribe(onState);
}
