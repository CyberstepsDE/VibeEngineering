# Readability check (measure, do not eyeball)

A screenshot cannot prove contrast, keyboard access or zoom. Measure these in the rendered page, for example in the page's own script context via `getComputedStyle` and a contrast calculation.

## A. WCAG 2.2 AA floor (failing any item rejects the design)

| Item | Requirement | Criterion | Exceptions in the norm |
|---|---|---|---|
| Text contrast | 4.5:1; large text 3:1 (24 px regular, or about 18.67 px bold) | 1.4.3 | Logos, decorative or disabled text |
| Non-text contrast | 3:1 for UI component boundaries, states and meaningful graphics; a custom focus indicator must also reach 3:1 against what is next to it | 1.4.11 | Inactive components; the browser's default focus ring |
| Focus visible | Every keyboard-operable control shows a visible focus | 2.4.7 | - |
| Focus not obscured | A focused control is not hidden by sticky headers or overlays | 2.4.11 | - |
| Keyboard | Everything works with the keyboard, in a logical order, with no trap | 2.1.1, 2.1.2, 2.4.3 | - |
| Target size | At least 24x24 CSS px, or enough spacing | 2.5.8 | Inline links in text; equivalent control elsewhere; essential or user-agent controls |
| Reflow | No two-dimensional scrolling at 320 CSS px wide | 1.4.10 | Content that needs a 2-D layout: data tables, maps, diagrams |
| Resize text | Text readable and functional at 200% | 1.4.4 | Captions and images of text |
| Text spacing | Survives line-height 1.5, paragraph spacing 2x, letter spacing 0.12em and word spacing 0.16em | 1.4.12 | - |
| Colour alone | Meaning is never carried by colour alone | 1.4.1 | - |
| Flashing | No more than three flashes in any second, unless below the general and red flash thresholds | 2.3.1 | - |
| Motion | Motion that starts automatically and lasts over 5 s can be paused; motion from interaction honours `prefers-reduced-motion` (2.3.3 is AAA, apply it as a house rule) | 2.2.2 | - |

Sources:
- https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
- https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/reflow.html

## B. House rules (stricter than WCAG; deviate only with a stated reason)

- Body text 16 px or larger; line-height 1.4-1.6 for body and 1.1-1.25 for headings.
- Measure of 45-75 characters for running text, never over 80 (Butterick; WCAG 1.4.8 AAA).
- Touch targets of 44 px on touch-first surfaces.
- A size scale the eye can rank: usually five sizes or fewer on one page. Data-dense screens may need more steps; keep them on the scale.
- Squint test: blur the screenshot. The answer to the decision sentence is still the first thing seen.
- 5-second test: a newcomer can say what the page is and what to do next.

## C. The protocol for a new or redesigned surface

1. Tab through the whole page. Check the order and that the focus is always visible, and press Enter and Space on each control.
2. Measure the contrast of body text, secondary text, accent text, buttons, borders of inputs, and the focus ring, in light and in dark.
3. Set the viewport to 320 px. Then zoom the text to 200%.
4. Emulate `prefers-reduced-motion: reduce` and forced colours (`forced-colors: active`). The page must stay usable in both.
5. Run the project's own a11y test or linter if it has one, and treat its output as evidence.
6. Take screenshots at 1440, 768 and 390 px for the rubric.
