# Changelog

All notable changes to Solid Explorer are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-01

### Added

- **Practice mode.** A new **Practice** tab asks for one length of the solid, such as "Find the
  length of AG", and the student finds the right-angled triangle that gives it before the working
  is shown:
  - they pick the three sides of the triangle, on the model or in the Lengths tab, and press
    **Check my triangle**. The app checks that the three lines join up, that they make a right
    angle, and that the length asked for is the longest side. Any such triangle counts, even one
    the Triangles tab does not list;
  - the message says what is wrong, for example that the corner is not square, or that the length
    is a short side. **Hint** gives a nudge and then picks two sides for them, and **Show me** gives
    the triangle;
  - they then type the length. It is right to two decimal places, and the message spots the usual
    slips: giving the square, adding the two short sides, or rounding;
  - while a question is open its length shows as `?` on the model, in the hover label, in the
    Lengths tab and in the working, and the Triangles tab is hidden, so the answer is nowhere on
    the screen. When the question is done, the full working shows and **Next question** carries on;
  - the questions are the longest sides of the solid's triangles that are not already given, in a
    random order. A new shape or a new way to define it starts the questions again. Renamed corners
    and the units are followed everywhere. Practice is not saved, so a reload starts it again.
  - Questions ask for lengths only. Angles are a possible later addition.

## [1.0.3] - 2026-11-16

### Fixed

- **Phones and small screens.** On a phone the toolbar ran off the right edge. That made the whole
  page wider than the screen (927 pixels on a 390 pixel phone), so most of the 3D view and the
  panel were out of sight. The prototype did the same. Now:
  - the toolbar wraps onto two rows (three on the very smallest screens) and never runs off the
    edge, at any width up to 960 pixels;
  - the panel is a sheet under the 3D view that follows the real height of the screen, and with it
    folded away the whole solid is still in view, because the lens widens on a tall screen;
  - a phone held sideways keeps the panel beside the 3D view, with the toolbar on one row;
  - buttons, tabs, fields and switches are bigger on a touch screen, and every field uses a text
    size of 16 pixels, so an iPhone does not zoom into the page when you tap one;
  - a tap may move up to 10 pixels and still be a tap, and it looks 14 pixels round itself for a
    line, so a finger can select one;
  - the page keeps clear of a notch and the home bar, asks Android to shrink it when the keyboard
    opens, and the status bar stays on one line.

### Changed

- **Windows between 861 and 960 pixels wide** now get the compact toolbar (without the words on
  Rotate, Pan and Clear), where the toolbar used to run off the edge.

## [1.0.2] - 2026-11-04

### Fixed

- **A display with a pixel ratio of 2, such as a Retina Mac.** The 3D view was drawn twice as big
  and shifted up and right, so the solid did not line up with its labels, it opened far too close,
  zooming out seemed to do very little, and the axis arrows were off the screen. The prototype did
  the same. The scene is now drawn at the right size on every display, and it follows the window
  when it moves to a screen with a different pixel ratio.
- **A solid that is too big for the lens.** A large solid, such as a cuboid 1000 by 600 by 400, was
  not drawn at all, because the camera could not see that far. The camera now works to the size of
  the solid.
- **The default view.** A cube of side 6 (and, a little less, the square pyramid) opened with its
  lower corner out of view. Every solid now opens fully in view, with room round it. The default
  cuboid is about 8 per cent further out than before.
- **Zoom is kept** when you change the theme, pick a line or a triangle, press Esc, switch an option
  on or off, change the units or rename a corner. Before, each of these put the zoom back. A new
  shape or a new size still does.
- **The panel arrow** points the other way round. It points at the edge when the panel is open, and
  out into the page when it is closed (on a phone, down when open and up when closed).

### Changed

- **One floor.** The flat grid in the page behind the 3D view is gone. The 3D ground grid is now
  one floor that goes all the way round the solid and fades out towards the horizon, in every
  view, instead of a small square of grid lying over a flat one. The Ground grid switch still turns
  it off.

## [1.0.1] - 2026-11-04

### Fixed

- **Working tab, the flattened triangle:** the label on the left side lost its first letters, so
  `CG = 4` showed as `G = 4`. The prototype did the same. The triangle now starts far enough in for
  the whole label to show, whatever the letters and the number are (a corner renamed to two letters
  or a length such as 1234.57 included), and the angle label no longer slips off the left edge of a
  tall, thin triangle. The triangle is a little narrower to make room, about 7 per cent for an
  ordinary one.

## [1.0.0] - 2026-11-04

### Added

- **Solid Explorer, version 1.0.** A teaching tool for Pythagoras' theorem and trigonometry in 3D
  solids, made by porting a single-file prototype into a tested, modular project. Behaviour matches
  the prototype, apart from the entries under Changed and Fixed below.
- **Seven solids** (cuboid, cube, square pyramid, rectangular pyramid, triangular prism, cone and
  cylinder) and **27 "Define by" modes** that set them from the lengths and angles a textbook gives.
- **20 right-angled triangles**, each shaded inside the solid, flattened to 2D, and worked through
  step by step: Pythagoras, then the angle with tan⁻¹, then a check with sin and cos. "Hide answers
  for practice" turns every answer into a question mark.
- **Controls:** rotate with momentum, pan, zoom and pinch, Iso, Front, Top and Right views, hover
  tooltips, keyboard shortcuts, corner letters you can rename, units, and light and dark themes.
- **One self-contained `index.html`** that works when opened from disk with no internet, with the
  Manrope font inlined, and the same app on GitHub Pages.
- **Tests for the maths**, and guides for adding a shape and a "Define by" mode, each with a worked
  example that the tests run so the guide cannot drift from the code.
- **Project files:** README, contributing guide, Code of Conduct, issue forms, a pull request
  template, and GitHub Actions workflows for checks, Pages and Releases.

### Changed

- **No console warning on view changes.** The prototype logged "THREE.Quaternion: Static .slerp() has
  been deprecated" on every frame of an Iso, Front, Top or Right animation. The build calls
  `slerpQuaternions`, which does the same sums, so the camera moves exactly as before and the
  console stays quiet.

### Fixed

- **Rectangular pyramid, "Base and slant edge":** the starting slant edge was 8.73, which made a
  pyramid 7.35 tall. Every other way of defining the rectangular pyramid starts with a height of 6,
  so switching to this one made the solid change shape for no reason. The starting slant edge is now
  7.63, which gives a height of 6 (to within 0.01), so the pyramid stays the same when you switch.
- **Cone, "Radius and angle at the base":** the starting angle was 60.3 degrees, which made a cone
  7.013 tall instead of 7. It is now 60.26 degrees, which gives a height of 7 (to within 0.01).
  Switching between the ways of defining the cone no longer nudges its height.
- **A saved shape that is not one of the seven** now falls back to the cuboid. In the prototype a
  few odd values, such as `"constructor"`, stopped the panel from drawing at all. This can only
  happen if browser storage is edited by hand.
