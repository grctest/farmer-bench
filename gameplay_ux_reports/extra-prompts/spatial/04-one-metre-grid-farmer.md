# One-metre-grid farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Grid telemetry board already publishes allocated cell size, rows × columns, chunk size, LOD state with reason and phase, coverage caps, per-field checksums and honest "no raster yet" states (`src/_astro/src/components/game/grid-telemetry.tsx:377-498`, `src/_elysia/app/src/protocol.ts:4120-4173`). What does not exist is the *choice and consequence* loop: there is no season-setup detail rung selector (1 m / 5 m / 10 m), no coverage brush or cap meter, no "Coverage simplified" banner driven by a live pass and no tick-count-versus-1,460 report. The player can inspect the grid, but cannot choose its precision or see a pass degrade in the moment.

## What the prompt asks for

- A season-setup "Map detail: 1 m / 5 m / 10 m" choice with ruleset gating visible before relying on cell data.
- Honest geometry: expected rows, columns and total cell count for a 1 m field.
- Layers actually allocated for the field, not merely described.
- Stable cell identity across zoom, chunk layout and layer changes.
- A 365-day, four-phase season advancing the grid the full 1,460 ticks, shown in the report.
- A pass past the cell-mask cap degrading visibly, with a logged reason, never null coverage or a claim of full cover.
- A season report with pass, fail or unavailable for geometry, allocation, addressing, cadence, cap and settlement.
- A cap meter, a "Coverage simplified" banner and a split-pass action.
- A grid status drawer with layers allocated, tick count and last tick.
- Keyboard zoom/paint, text on the cap meter and reduced-motion chunk handling.
- A bounded, labelled detail rung with a remembered default, and deal-before-Apply showing cells, cap, simplification and cost.
- An in-dialog simplification receipt rather than only a journal line.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cell size and geometry | yes | yes | no | `src/_astro/src/components/game/grid-telemetry.tsx:411-424` shows allocated/requested cell size and cells; `463-485` shows `widthCells × heightCells` and chunk size |
| Total cell count | yes | yes | no | `grid-telemetry.tsx:421-424` (`cells.toLocaleString`); `src/_elysia/app/src/protocol.ts:4122-4125` |
| Allocated layers and channels | yes | partial | no | `grid-telemetry.tsx:961-1062` groups soil/growth/channels with units and `seed only`/`advanced` status; source `observation.ts:5181-5204` |
| LOD state, reason and phase | yes | partial | no | `grid-telemetry.tsx:429-441` badge with title, `486-498` downgrade list with reason and decided phase |
| Live checksum and coverage | yes | no | no | `grid-telemetry.tsx:1042-1052` short checksum plus a "covers …" sentence from `src/_elysia/app/src/sessions/observation.ts:5175-5180` |
| Coverage caps published | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:305-309`; `src/_elysia/app/src/protocol.ts:4262-4267` |
| Simplified/unavailable map state | yes | no | no | `coverage-receipt.tsx:91-130`, `163-185` distinguish simplified, cell-cap and unsupported-resolution states |
| Cap fallback notice | yes | no | no | `coverage-receipt.tsx:195-197`, `310-327` from `WORK_ORDER_MASK_FALLBACK` (`src/_astro/src/game/language.ts:1039-1040`) |
| Season detail rung selector | no | no | no | Start screen offers seed and mode only (`src/_astro/src/components/game/start-farm-screen.tsx:37-147`); no 1/5/10 m control anywhere |
| Cap meter / live brush cell count | no | no | no | No brush exists; the farm map is a card board (`src/_astro/src/components/game/farm-board.tsx:128-176`) |
| Tick count / 1,460 comparison | no | no | no | `SpatialView` has cache bumps and per-field chunk stats but no season tick count (`src/_elysia/app/src/protocol.ts:4241-4271`) |
| Split-pass action | no | no | no | No tool or control splits a pass into cap-sized pieces; `action-fields.ts` has no mask field |
| Degradation banner in briefing | partial | no | no | Downgrade appears as a drawer list (`grid-telemetry.tsx:486-498`) and a season recap row (`src/_astro/src/game/season-recap.ts:695-705`), not in a morning briefing |
| Evidence rows | partial | no | no | `src/_astro/src/game/season-recap.ts:623-792` has Grid world, cache, checksums, LOD, Day close, Zone strips and Layer inventory; no explicit cap or tick-cadence row |

## Gaps

- **No detail choice.** The start-farm screen collects a seed and mode (`start-farm-screen.tsx:37-147`); there is no 1 m / 5 m / 10 m selector, no memory estimate at selection and no remembered default. The player cannot choose precision.
- **No cap meter or brush.** `get_grid_status` is offered as a tool button in the grid drawer (`grid-telemetry.tsx:1068-1083`), but painting and live cell counting are absent. The cap is a sentence in a receipt (`coverage-receipt.tsx:305-309`), not a fill bar.
- **No simplification banner at commit.** The mask-fallback notice is rendered after the fact in the Coverage receipt (`coverage-receipt.tsx:310-327`); the Apply footer has no "simplified coverage" warning.
- **No cadence evidence.** Nothing in `src/_elysia/app/src/protocol.ts:4241-4271` reports ticks this season or a 1,460-tick target, and the recap has no cadence row (`season-recap.ts:695-792`).
- **Cell identity cannot be observed.** The projection has per-field checksums and sampled cells in the day-close receipt (`protocol.ts:4137`, `4092-4113`), but no cell picker on a map and no zoom/layer-change identity view.
- **Ruleset gate is a bare id.** A real ruleset is shown in the farm summary (`farm-summary.tsx:273-277`) and history desk, but nothing says "1 m grids are available in Realism seasons only" or disables a control with that reason.
- **Layer inventory exposes raw engine names.** `grid-telemetry.tsx:988-1028` renders names like `moistureMm` and `gddAccum` in a monospace button; units are derived by suffix (`layerUnit`, `224-234`) rather than shown as a plain-language label.
- **"Not published" is the dominant empty state.** `grid-telemetry.tsx:372-375`, `524-527`, `554-561` and `1064-1067` repeatedly defer to `get_grid_status`, which is an engine read the player cannot see as a designed surface.

## Proposed UX

- **Season setup detail card:** three radio cards — "1 m · finest", "5 m · balanced", "10 m · coarsest" — each with rows × columns, a cell-count estimate and a memory note. Gate 1 m to Realism with a visible disabled reason and a link to ruleset settings; default to the last used rung. Reuse the schema-driven form and curated field metadata (`src/_astro/src/game/action-fields.ts:22-27`).
- **Grid status drawer:** keep the existing field table (`grid-telemetry.tsx:377-461`) but move the tick count and last tick to the top, with a plain "Year 1, 365 days, four phases — 1,460 ticks" line when published, or "Tick count unavailable" otherwise.
- **Coverage brush with cap meter:** a fill bar reading "380 of 256 cells" with the remaining headroom; the bar carries text, not colour alone. Applying past the cap opens a dialog: "This pass covers 380 cells; the cap is 256. Coverage will be simplified." with "Split the pass" and "Cancel".
- **Degradation banner:** persistent in the briefing and on the map badge — "Coverage simplified to a bounded estimate. Your pass still applies, but cell-level detail is reduced." Link to the split action.
- **Split at the cap:** one press fills the mask into cap-sized pieces, each counted before commit; the plan is shown, not silently applied.
- **Apply footer:** cells covered, cap, simplification state and crew cost in one block; Apply reads "Apply simplified coverage" in words when it will degrade, and is disabled with "Coverage unavailable" when the mask cannot be built.
- **Receipt:** reuse `src/_astro/src/components/game/action-dialog.tsx:1061-1129` to keep worked percentage, chunks logged and cap beside the drawn mask, with "Split the pass" and "Close".
- **Evidence card:** add geometry, allocation, addressing, cadence, cap and settlement rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).

## Data and server needs

- Publish a season tick counter and the expected 1,460-tick target; today `SpatialView` has no cadence field (`src/_elysia/app/src/protocol.ts:4241-4271`).
- Publish the cap as a live value in the application preview, not only as static caps plus a post-hoc note (`protocol.ts:4262-4267`, `coverage-receipt.tsx:305-309`).
- Publish a mask summary with worked cells, cap and a simplification reason on the order so the dialog and receipt read one source; `SpatialApplicationView` already carries `workedFraction` and `parity` as a good precedent (`protocol.ts:4205-4220`).
- Publish the resolved detail rung and its ruleset gate at session start; the start screen only posts seed and mode (`start-farm-screen.tsx:42-49`).
- Publish a stable cell-address view (cell index, chunk, row/column) so identity across zoom can be shown; the day-close receipt has sampled cell indices (`protocol.ts:4092-4113`) but the map has no cell picker.
- No personal data is involved; checksums are short and expanded in a details disclosure.

## Accessibility

- Cell size and cap are plain units; the cap meter carries text ("380 of 256"), matching the existing exact-value labels (`grid-telemetry.tsx:281-294`).
- Degradation uses an icon, a label and a hatch pattern, never colour alone; the existing LOD badge uses a word and a title (`grid-telemetry.tsx:429-435`).
- Keyboard: plus/minus zooms, arrows paint, and the cap warning is announced through an aria-live region; no such handlers exist today.
- Reduced motion removes chunk pop-in; the map changes in one step, consistent with `src/_astro/src/styles/global.css:216-235`.
- "Cell mask cap" gets a first-use sentence: "the most cells one pass can remember exactly".
- At 360 px the detail card, cap meter and receipt stack without overflow; current tables scroll (`grid-telemetry.tsx:377`), so new controls need a stacked layout.
- Axe-clean with the brush open; the cap meter's accessible name reads "380 of 256 cells" to match its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be divided into small cells and that more detail costs memory.
- **Likely misconception:** "1 m means every cell is exact no matter how big the pass." The cap meter and simplified receipt correct it.
- **First success:** seeing the 1 m map and painting a small pass that stays exact.
- **Teaching order:** detail selector, cell count, small pass, cap warning, simplified receipt, cadence report.
- **Safe practice:** a practice field; a simplified pass is labelled and can be cancelled before commit (practice badge at `session-list.tsx:52-56`).

## Usability risks

- **The player believes a simplified pass was exact** - prevention: banner, hatch and receipt all say "simplified"; recovery: split the pass.
- **Coverage that could not be built silently becomes full cover** - prevention: Apply disables with "Coverage unavailable"; recovery: reduce the area.
- **Trust risk: the cap meter disagrees with the receipt** - prevention: both read the same order summary; recovery: the evidence card lists both numbers.
- **1 m is chosen on a huge field and detail is lost later** - prevention: a memory estimate at selection; recovery: switch rung or field.
- **The pass is painted before the cap is noticed** - prevention: show remaining headroom, not only two numbers; recovery: "Split at the cap" keeps the drawn mask.
- **Changing the rung silently rescales the mask** - prevention: preview the new cell count; recovery: undo restores the previous rung and mask.

## Emotional experience and pacing

- **Before:** the excitement of precision.
- **During:** careful painting while the cap meter fills; keep the dialog at juice level 1.
- **After:** satisfaction when cells are exact; frustration when simplified, but trust because it was visible.
- **Peak and ending:** the cap warning arriving before the pass is the peak; the ending is a season report with ticks and cap events explained. Remove the feeling of a silent downgrade.

## Juice and feedback moments

- **Detail switch** (level 1): the map sharpens from 5 m to 1 m; reduced motion: instant; sound: none.
- **Cap warning** (level 1): the meter turns amber with a text line; reduced motion: static; sound: none.
- **Simplified pass applied** (level 2): the hatch settles with a "72% worked" chip; reduced motion: static; sound: one low note.
- **Full-year tick milestone** (level 3): at 1,460 ticks a small "full year" seal; reduced motion: static; sound: a quiet chime. Earned once, never routine.

## Open questions

- What is the right default detail for a first season?
- Should the cap be a hard limit or an automatic split, and who chooses?
- How much of the tick count belongs in the player's view versus the evidence view?
- Can the engine publish a stable cell address for a zoom/layer identity view?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A 1 m field shows the expected cell count, and a cell keeps its identity after zoom and layer changes.
- [ ] The season advances the grid once per phase and the report compares the tick count with 1,460, or says unavailable.
- [ ] Exceeding the mask cap produces a visible, logged simplification, never null coverage shown as full.
- [ ] Coverage that cannot be built is not applied.
- [ ] Map detail is gated by ruleset with a visible reason.
- [ ] Evidence rows for geometry, allocation, cadence, cap and settlement are pass, fail or unavailable.
- [ ] Map detail is a bounded labelled choice with the current rung, cell count and remembered default; no free-text cell size.
- [ ] The deal (cells, cap, simplification, cost) is visible before Apply, and a simplified pass ends in a receipt saying "simplified" in words.
- [ ] No chunk id, layer id or raw cap field name appears on the player surface; ids live in a details disclosure.
- [ ] At 360 px there is no horizontal overflow, paint controls are 44 px and axe is clean with the brush open.
- [ ] A test names the behaviour: painting past the cap yields a simplified receipt whose worked percentage equals the drawn mask, never "full cover".

## Core dependencies (out of scope)

- Grid geometry, raster allocation, tick cadence and the mask cap are engine-owned; the UI displays the cap and fallback and never invents a coverage mask.
- The 1 m ruleset gate and the resolved detail rung are engine/session config concerns; the UI can only show what is published.
- Unavailable coverage is shown as unavailable, not as an estimate.
