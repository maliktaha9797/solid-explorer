// The worked sheet for one right-angled triangle, as an HTML string: the flattened triangle, then
// the steps a student would write (Pythagoras, tan inverse for the angle, a check with sin and cos).
// With `hide` on, every answer becomes ?, including inside the square root and inside tan inverse.
//
// Shared by the Working tab and the Practice tab. Pure: it reads nothing from the page.
//
//   built    the built shape (its verts)
//   tri      { pts: [P, Q, R], note }: the right angle is at Q and the angle of interest at P
//   renames  the student's corner letters, unit  the unit shown, hide  whether answers are hidden
import { solveRightTriangle } from '../geometry/solver.js';
import { fmt, deg, nm, tx } from '../format.js';
import { flatTriangleSvg } from './flat-triangle.js';

export function sheetHtml({ built, tri, renames, unit, hide }) {
  const [Pn, Qn, Rn] = tri.pts.map((n) => nm(renames, n));
  const { adj, opp, hyp, theta } = solveRightTriangle(
    built.verts[tri.pts[0]],
    built.verts[tri.pts[1]],
    built.verts[tri.pts[2]],
  );
  const A = (t) => (hide ? `<span class="hid">?</span>` : `<span class="ans mono">${t}</span>`);
  const svg = flatTriangleSvg({ Pn, Qn, Rn, adj, opp, hyp, theta, hide });
  return `<div class="sheet">
      <div class="hd"><b>Triangle ${Pn}${Qn}${Rn}</b><span>Right angle at ${Qn}</span></div>
      <div class="bd">${svg}
        <p class="sub" style="margin:0 0 6px">${tx(renames, tri.note)}</p>
        <div class="step"><h4>Pythagoras</h4>
          ${Pn}${Rn}² = ${Pn}${Qn}² + ${Qn}${Rn}²<br>
          ${Pn}${Rn}² = ${fmt(adj)}² + ${fmt(opp)}² = ${A(fmt(adj * adj) + ' + ' + fmt(opp * opp) + ' = ' + fmt(hyp * hyp))}<br>
          ${Pn}${Rn} = √${hide ? '?' : fmt(hyp * hyp)} = ${A(fmt(hyp) + ' ' + unit)}
        </div>
        <div class="step"><h4>Trigonometry, angle θ at ${Pn}</h4>
          opposite ${Qn}${Rn} = ${fmt(opp)}, adjacent ${Pn}${Qn} = ${fmt(adj)}<br>
          tan θ = ${fmt(opp)} ÷ ${fmt(adj)} = ${A(fmt(opp / adj))}<br>
          θ = tan⁻¹(${hide ? '?' : fmt(opp / adj)}) = ${A(deg(theta))}
        </div>
        <div class="step"><h4>Check with sin and cos</h4>
          sin θ = ${fmt(opp)} ÷ ${hide ? '?' : fmt(hyp)} = ${A(fmt(opp / hyp))}<br>
          cos θ = ${fmt(adj)} ÷ ${hide ? '?' : fmt(hyp)} = ${A(fmt(adj / hyp))}
        </div>
      </div></div>`;
}
