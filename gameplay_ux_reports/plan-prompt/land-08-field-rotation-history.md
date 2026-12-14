# Field rotation history - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-08-field-rotation-history.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine persists a bounded four-season field history, computes rotation acceptance, diversity and pathogen pressure, and rejects strict rotation violations at planting, but the dashboard shows only a one-line history in the Crop desk and never previews the penalty or credit before the seed is booked.

## What the prompt asks for

- The four-season crop memory always visible on the field, never buried in a report.
- The rotation penalty or credit shown before the seed is booked.
- Honest history: a missing year is flagged, an out-of-order entry explained, nothing silently skipped.
- Per-zone histories carried alongside the field history.
- Durability proven: the memory survives the year boundary and drops the oldest season at five.
- Rotation taught as agronomy, not a menu preference.
- Guided surfaces: a History strip on every field card, a next-crop chip in the plan queue, a harvest reconciliation card and a risk suggestion.
- Manual: a field history panel, a rotation-aware crop planner and a repair-history explanation.
- An AI two-cycle rotation replay separating penalty, legume credit and diversity bonus.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-season history on the field | no | partial | no | Only the Crop desk "Field conditions" grid shows a muted one-liner (`crop-desk.tsx:1041-1046`), fed by `fieldHistoryRow` (`crop-plan.ts:446-503`); no History tab in the field drawer (`field-desk.tsx:231-430`) |
| Rotation chip in the plan queue | no | no | no | Suggestions carry no rotation signal (`suggestions.ts:97-341`); the plan tray shows cost and round lines only (`plan-tray.tsx:1-122`) |
| Penalty or credit before booking seed | no | partial | no | `rotationAcceptance` is enforced in the planting work order (`registry-work-order-planting.ts:1457-1470`); the action dialog preview shows a refusal code after Review, not the factor before (`action-dialog.tsx:249-330`) |
| History honest when a gap exists | no | no | no | `fieldHistoryRow` maps seasons to crop ids and joins them with arrows, with no gap marker (`crop-plan.ts:470-490`); `fieldHistoryView` slices the last four silently (`observation.ts:985-991`) |
| Per-zone history alongside the field | no | no | no | Zone history lives in state (`crop-zone-commit.ts:200-240`); no zone projection reaches the dashboard (`observe-views.ts:2732-2870`) |
| Harvest reconciliation itemized | no | partial | no | Harvest lots and attributed causes appear in the Crop desk (`crop-desk.tsx:568-660`); the N removal/fixation summary is engine-only (`crop-completion.ts:1590-1620`) |
| Diversity meter | no | partial | no | `diversityIndex` is printed as a percentage in the same one-liner (`crop-desk.tsx:1041-1046`); no gauge, words or crop list |
| Compare two rotations | no | no | no | No comparator; `rotationAcceptance` exists in the public engine (`engine.ts:774`) but no UI calls it for a hypothetical crop |
| Repair history | no | no | no | No repair surface or explanation; duplicates are handled engine-side |
| AI two-cycle replay | no | no | partial | Trace groups tool names and error codes per round only (`decision-trace-panel.tsx:60-120`) |

Legend: yes = supported end to end; partial = reachable but unshaped; no = not represented.

## Gaps

- History is buried: it appears only in the Crop desk, in 10px muted text, not on the field card, the map tile or the plan queue.
- The rotation verdict is retrospective. `fieldHistoryView` computes it for `field.cropStand?.cropId` (`observation.ts:993-1014`) - the crop already in the ground - so the player reads the penalty after planting, not before.
- The history line drops everything that makes it a story: `fieldHistoryRow` keeps crop ids only, discarding year labels and yields (`crop-plan.ts:470-486`), so "corn → corn → corn" has no years, no outcomes and no effects.
- No gap handling: a missing year is silently skipped in the join, contrary to the prompt's honesty requirement.
- No per-zone history, no diversity meter with words, no two-cycle comparator, no repair explanation.
- No legume credit line in any harvest summary; `harvestSummaries` and the nutrient settlement are not surfaced in the dashboard (`crop-completion.ts:1590-1620`).
- No next-crop preview: the plant dialog is a generic schema form (`action-dialog.tsx:133-248`), and `rotationNitrogenCredits` is only used by the nitrogen-guidance tool (`observe.ts:776-818`).

## Proposed UX

- **History strip** on every field card (map selection and field drawer): four year cells in order, each with a crop icon, year label, yield if known, and an effect badge (bonus, penalty, gap). The strip expands to a timeline with planting and harvest detail.
- **Rotation chip** in the plan queue and field card: green "Soybean after corn: establishment bonus", amber "Corn after corn: yield penalty, capped", grey "History gap: effect estimated conservatively". Text plus icon, never colour alone.
- **Next-crop preview** inside the plant dialog: expected yield factor, nitrogen credit or debit, diversity change and one plain sentence; a legume alternative one click away when the penalty is amber.
- **Harvest reconciliation card** in the journal: "Corn removed X lb N. Soybean fixed Y lb N. Your soil pool changed by Z." each on its own line, with the settled numbers marked as final.
- **Diversity meter**: a 0-100 gauge with words ("monoculture / mixed / diverse") and the crops that count, plus a small data table as the accessible twin.
- **Zone detail** on the same strip: a zone that diverges is named ("Zone 4 has two years of continuous corn") and links to its own mini-history.
- **Rotation reset moment** when a legume breaks a corn streak: the field card celebrates once with the bonus shown.
- **Repair history** panel: a non-blocking explanation of the conservative estimate and one "Repair" action that never destroys the timeline.
- **Two-cycle comparator** after the first completed rotation: the same rotation aligned by year, with the second cycle's outcome.
- Primary flow: read the strip -> read the chip -> preview the next crop -> plant with the effect shown -> harvest reconciliation -> next season's strip.

## Data and server needs

- Enrich `FieldHistoryView` (`protocol.ts:1061-1074`) with year labels, yields and a per-season effect summary; today it carries cropId, yearIndex and an optional yield.
- Add `ZoneHistoryView` for per-zone seasons and rotation verdicts (`field-history.ts:488-510`).
- A next-crop preview endpoint or dry-run detail for `plant_field` that returns `penaltyFactor`, `reasons`, `advice`, nitrogen credit and diversity delta, using the same `rotationAcceptance` as the gate (`field-history.ts:154-215`).
- Surface `diversityIndex` with its band words and counts, not just the raw number.
- A history-gap flag and a repair operation in the protocol; the engine already tolerates missing years (`crop-completion-harvest.ts:153-170`).
- Harvest summary nitrogen lines in the journal payload (`crop-completion.ts:1590-1620`).
- Trace events that name the rotation verdict per planting call (`decision-trace.ts:1-120`).

## Accessibility

- The timeline is keyboard-navigable; each row announces "Year N: corn, penalty applied".
- Effects use text and icon as well as colour; the diversity gauge has a text value and a data table.
- Numbers are tabular with units (lb N/ac, %, bu/ac); the strip never relies on arrows alone.
- Reduced motion keeps the timeline static and replaces the reset celebration with a static badge.
- Focus returns from the plant dialog to the field card.

## Player mental model and learnability

- **Prerequisites:** the student knows crops are planted in sequence and that some sequences are better than others.
- **Likely misconception:** the history strip is a record, not a lever. The next-crop preview must show the penalty or credit before the seed is booked.
- **First success:** open a field with three corn years and see the next-crop preview name the penalty and offer a legume alternative.
- **Teaching order:** read the strip, read the rotation chip, preview the next crop, plant with the effect shown, harvest the reconciliation.
- **Safe practice:** the history panel and comparator are read-only, and a "history needs repair" warning never blocks play.

## Usability risks

- **Discovering the penalty after harvest** - prevention: the plant dialog shows the expected yield factor and N credit or debit; recovery: the harvest reconciliation itemizes what actually happened.
- **Trusting an average over a divergent zone** - prevention: a divergent zone is named on the field card; recovery: zone history is reachable from the same strip.
- **Panicking at a missing year** - prevention: a gap is flagged as a conservative estimate; recovery: Repair history explains the correction and the timeline stays readable.
- **Reading a penalty factor as a final yield loss** - prevention: label it "rotation factor, applied at planting" and separate it from weather and pest losses; recovery: the harvest card reconciles the estimate against the settled result.

## Emotional experience and pacing

- **Before:** curiosity about the field's story.
- **During:** pattern reading - penalty, credit, diversity - and an intentional choice.
- **After:** understanding, when the harvest writes the next line.
- **Peak and ending:** the rotation-reset celebration after a legume breaks a corn streak is the peak; the four-season strip adding a row and dropping the oldest is the ending.

## Juice and feedback moments

- **Rotation preview** (level 1): the chip turns green, amber or grey with the plain sentence as the crop choice changes; reduced motion: same; sound: none.
- **Rotation reset** (level 3, milestone): the field card celebrates the legume bonus once and the diversity meter steps up; reduced motion: static badge and meter; sound: none.
- **Harvest reconciliation** (level 2): removal and fixation lines settle into the soil-pool change, ending exactly on the settled value; reduced motion: final lines; sound: none.

## Open questions

- Is four seasons the right memory length to feel a rotation without feeling like a ledger?
- Should the diversity meter change a decision, or only describe it?
- How should the game treat a player who intentionally plants continuous corn for a year or two?

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its legume release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Per-zone history is visible without losing the field-level view.
- [ ] Keyboard-only navigation reaches the history and the planner.
- [ ] The AI trace separates the penalty, the legume credit and the diversity bonus.

## Core dependencies (out of scope)

- The rotation acceptance curve, nitrogen fixation, removal and diversity index are engine math (`field-history.ts:154-215`).
- Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state.
- Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - History is buried: it appears only in the Crop desk, in 10px muted text, not on the field card, the map tile or the plan queue. - still open
  - The rotation verdict is retrospective. `fieldHistoryView` computes it for `field.cropStand?.cropId` (`observation.ts:993-1014`) - the crop already in the ground - so the player reads the penalty after planting, not before. - still open
  - The history line drops everything that makes it a story: `fieldHistoryRow` keeps crop ids only, discarding year labels and yields (`crop-plan.ts:470-486`), so "corn → corn → corn" has no years, no outcomes and no effects. - still open
  - No gap handling: a missing year is silently skipped in the join, contrary to the prompt's honesty requirement. - still open
  - No per-zone history, no diversity meter with words, no two-cycle comparator, no repair explanation. - still open
  - No legume credit line in any harvest summary; `harvestSummaries` and the nutrient settlement are not surfaced in the dashboard (`crop-completion.ts:1590-1620`). - still open
  - No next-crop preview: the plant dialog is a generic schema form (`action-dialog.tsx:133-248`), and `rotationNitrogenCredits` is only used by the nitrogen-guidance tool (`observe.ts:776-818`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
