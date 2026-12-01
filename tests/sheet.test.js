// The worked sheet, shared by the Working tab and the Practice tab. Pure: it returns a string.
import { describe, expect, it } from 'vitest';
import { MODES } from '../src/modes.js';
import { buildShape } from '../src/shapes/index.js';
import { freshDims } from '../src/ui/dims-model.js';
import { sheetHtml } from '../src/ui/sheet.js';

const built = buildShape('cuboid', freshDims(MODES.cuboid[0], null).dimVals);
const tri = built.tris[built.tris.length - 1];
const make = (over = {}) =>
  sheetHtml({ built, tri, renames: {}, unit: 'cm', hide: false, ...over });

describe('sheetHtml', () => {
  it('shows the worked answers when answers are not hidden', () => {
    const html = make();
    expect(html).toContain('class="sheet"');
    expect(html).toContain('Pythagoras');
    expect(html).toContain('class="ans mono"');
    expect(html).not.toContain('class="hid"');
  });

  it('replaces every answer by ? when hidden, including inside the root and tan inverse', () => {
    const html = make({ hide: true });
    expect(html).not.toContain('class="ans mono"');
    expect(html).toContain('√?');
    expect(html).toContain('tan⁻¹(?)');
    // the longest side is not written anywhere as a number
    const [P, , R] = tri.pts;
    const [px, , rx] = [built.verts[P], 0, built.verts[R]];
    const len = Math.hypot(px[0] - rx[0], px[1] - rx[1], px[2] - rx[2]);
    expect(make()).toContain(len.toFixed(2)); // it is there when not hidden, so the check below means something
    expect(html).not.toContain(len.toFixed(2));
    expect(html).not.toContain(String(Math.round(len * len)));
  });

  it('follows renamed corners and the unit', () => {
    const [P, Q, R] = tri.pts;
    const html = make({ renames: { [P]: 'X', [Q]: 'Y', [R]: 'Z' }, unit: 'mm' });
    expect(html).toContain('<b>Triangle XYZ</b>');
    expect(html).toContain('Right angle at Y');
    expect(html).toContain('XZ² = XY² + YZ²');
    expect(html).toContain(' mm<');
  });

  it('works for a triangle the Triangles tab does not list (it has no note)', () => {
    const own = { pts: tri.pts, note: '' };
    expect(() => sheetHtml({ built, tri: own, renames: {}, unit: 'cm', hide: true })).not.toThrow();
  });
});
