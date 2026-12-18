# Field rotation history - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/land-08-field-rotation-history.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the crop desk already shows a bounded field history, a rotation verdict with reasons and advice, a diversity percentage and a continuous-crop hint, and the guided crop wizard puts the rotation effect into its planting preview; but the history is still a text join rather than a four-season strip, the planting dialog itself never shows the effect, there is no nitrogen removal or fixation reconciliation, no per-zone history, no gap or repair language, and no two-cycle comparator. Since the previous report the per-field history detail has grown a rotation panel with consecutive years, required interval and advice, and the server now publishes a rotation checker slice - but the frontend never reads that slice, so the plan queue still has no rotation chip.

## What the prompt asks for

- Make the four-season crop memory always visible on the field, never buried in a report.
- Show the rotation penalty or credit before the seed is booked.
- Keep history honest: a missing year is flagged, an out-of-order entry is explained, nothing is silently skipped.
- Carry per-zone histories alongside the field history.
- Prove durability: the memory survives the year boundary and drops the oldest season at five.
- Teach why rotation is agronomy, not a menu preference.
- Guided Farm: a `History` strip on every field card, a next-crop rotation chip in the plan queue, a harvest reconciliation card and a suggestion when a rotation is at risk.
- Manual: the field history panel, a rotation-aware crop planner and a `repair history` explanation; Records > Fields > History.
- AI cockpit: a two-cycle rotation replay showing the penalty, the legume credit and the diversity bonus as separate events.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-season history visible on the field | partial | partial | no | The crop desk prints `History corn → corn → soybean · 3 crops · diversity 66%` as one text line (`crop-desk.tsx:1885-1911`) from `fieldHistoryRow` (`crop-plan.ts:1029-1108`); the field detail repeats it as a list (`crop-desk.tsx:1931-2023`); no strip, icons or year labels |
| Rotation penalty or credit before planting | partial | partial | no | The guided crop wizard passes history into `cropPlan` and the preview shows a `Rotation effect` line (`crop-season-wizard.tsx:43-52`; `season-plan.ts:163-186`); the action dialog for `plant_field` shows no rotation (`action-dialog.tsx` has no rotation reference) |
| Rotation chip in the plan queue | no | no | no | No rotation reference exists in the plan tray or suggestions; the server publishes `desks.crop.rotation` with crops, field count and enabling tool (`protocol.ts:3228-3240`) but nothing in `src/_astro/src` reads it |
| Harvest reconciliation with N removal and fixation | no | partial | no | Harvest attribution itemizes loss factors only (`harvest-attribution.ts:180-311`); no nitrogen line exists, and the desk footnote says the per-year penalty in bushels and dollars and the legume N credit ledger are not published (`crop-desk.tsx:2024-2029`) |
| Gap flagged, out-of-order explained, repair path | no | no | no | A missing year is simply absent from the four seasons the server slices (`observation.ts:4689-4695`; `protocol.ts:3518-3528`) and nothing flags it; no `Repair history` action exists |
| Per-zone history | no | no | no | Zone histories are persisted and bounded to four seasons in the engine (`field-history.ts:249-316`) but never projected into the dashboard; the zone board shows current stage and GDD only (`field-desk.tsx:824-834`) |
| Durability across the year boundary | partial | partial | no | The server slices the last four seasons (`observation.ts:4689`) and the UI prints whatever it receives with no "oldest dropped" explanation |
| Diversity meter with words | no | no | no | Only the raw percentage in the text line (`crop-desk.tsx:1889-1891`); no gauge, no `monoculture / mixed / diverse` words and no list of counting crops |
| Next-crop comparison / two-cycle comparator | no | partial | no | The verdict names the next crop, its interval and reasons (`crop-desk.tsx:1985-2023`); there is no side-by-side compare and no second-cycle replay |
| AI rotation replay | no | no | partial | Round trace groups tool calls by domain (`decision-trace-panel.tsx:195-270, 348-400`); no rotation event grouping |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The history is a sentence, not a memory.** `history.seasons.join(' → ')` (`crop-desk.tsx:1887`) loses the year labels and yields that the projection already carries (`FieldHistoryView.seasons[].yearIndex`, `yieldPerAcre`, `protocol.ts:3520-3524`; `FieldSeasonRow`, `crop-plan.ts:1023-1027`).
- **The penalty is absent where the seed is booked.** Only the wizard preview shows the rotation line (`season-plan.ts:163-186`); the `plant_field` action dialog never composes it, so a player who plants from the field desk learns the penalty after harvest.
- **The N ledger is explicitly unpublished.** The rotation card's footnote says per-year penalty in bushels and dollars and the legume N credit ledger are not published in this view (`crop-desk.tsx:2024-2029`), so there is no reconciliation card.
- **Missing years vanish.** With no gap row, a skipped season looks like a shorter rotation and can make continuous corn read as a rotation.
- **Diversity has no meaning layer.** A bare `%` with no band words and no list of which crops count (`crop-desk.tsx:1889-1891`).
- **Zone divergence is invisible.** The prompt's "Zone 4 has two years of continuous corn" has no data path to the dashboard and no surface.
- **No repair path.** There is no `history needs repair` warning, explanation or correction action.
- **The rotation effect is not in the plan queue.** A field at a third corn year gets no chip or suggestion until the player opens the crop desk.
- **The rotation checker slice is dead data.** (new) `desks.crop.rotation` is published with `crops`, `fieldCount` and `enablingTool` (`protocol.ts:3228-3240`; `observation.ts` v6 desk), but no frontend module consumes it, so the one server-side rotation overview never appears.
- **The planting receipt has no rotation line.** (new) The action receipt renders the result code and settlement details (`action-dialog.tsx:1095-1108`), but the rotation effect applied at planting is not among them.

## Proposed UX

- **History strip on the field card** (Field desk, one row under the field name): four season cells, newest right, each with a crop icon plus a crop name, the year label and an effect badge (`penalty`, `credit`, `reset`, `gap`); the strip expands to a detail list with planting and harvest entries, including per-zone rows. Empty seasons read `no record` in muted text, never as a zero-effect row.
- **Rotation chip in the plan queue:** green `Soybean after corn: establishment bonus`, amber `Corn after corn: yield penalty, capped`, grey `History gap: effect estimated conservatively`, each with a `Preview` action.
- **Next-crop preview** in the planting confirm: `Expected yield factor 92% (est.)`, `Nitrogen -40 lb N/ac (est.)`, `Diversity 66% -> 50%`, and one plain sentence. The factors are labelled `est.` because the harvest settles them.
- **Harvest reconciliation card** (shared shell with planting): `Corn removed 180 lb N/ac. Soybean fixed 0. Soil pool changed by -180 lb N/ac.` each on its own line, with the settled receipt stamp.
- **Diversity meter:** a 0-100 gauge with `monoculture / mixed / diverse` and the crops that count, backed by a data table.
- **Rotation reset moment:** when a legume breaks a corn streak, the field card says `Rotation reset - legume credit` and the meter steps up.
- **Two-cycle comparator:** the same rotation run twice, aligned by year, with the second cycle's outcome; unlocked after the first completed rotation.
- **Repair history:** `This entry is duplicated; the oldest copy was ignored` and `History gap - effect estimated conservatively`, each with a non-destructive explanation and a receipt of what was corrected.
- **Primary flow:** read the strip -> read the chip -> preview the next crop -> plant with the effect shown -> harvest the reconciliation.

## Data and server needs

- Project the season `yearIndex` and `yieldPerAcre` into the strip cells and keep them when a season is dropped (`protocol.ts:3520-3524`; `observation.ts:4689-4695`).
- Publish an explicit gap row (`yearIndex`, `missing: true`, `estimated: true`) instead of omitting a season (`protocol.ts:3518-3528`).
- Publish the nitrogen removal and fixation per harvest and the soil-pool delta as a typed reconciliation, replacing the "not published" footnote (`crop-desk.tsx:2024-2029`).
- Expose the rotation effect to the action dialog plan (`season-plan.ts:163-186`) so `plant_field` previews it, not just the wizard (`crop-season-wizard.tsx:43-52`).
- Render the existing rotation checker slice in the plan queue or a rotation panel (`protocol.ts:3228-3240`).
- Add a per-zone history slice to `desks.crop` beside `fieldHistory` (`field-history.ts:249-316`).
- Add a `repair_field_history` tool (or a read-only explanation of the ordering invariant) with a receipt.
- Publish the diversity band words and the crops that count with `diversityIndex` (`protocol.ts:3525-3527`).

## Accessibility

- The timeline is keyboard-navigable, and each row announces `Year 3: corn, penalty applied`.
- Effects use text and icon as well as colour; the strip is a real list, not an image.
- Numbers are tabular with units (`lb N/ac`, `%`, `bu/ac`).
- The diversity gauge has a text value and a data table.
- At 360 px the four-row strip becomes a vertical list with year labels kept, and the comparator stacks its two cycles.
- Reduced motion keeps the timeline static; the reset badge appears in place.

## Player mental model and learnability

- **Prerequisites:** the student knows crops are planted in sequence and that some sequences are better than others.
- **Likely misconception:** the history strip is a record, not a lever. The next-crop preview must show the penalty or credit before the seed is booked.
- **First success:** open a field with three corn years and see the preview name the penalty and offer a legume alternative.
- **Teaching order:** read the strip, read the chip, preview the next crop, plant with the effect shown, harvest the reconciliation.
- **Safe practice:** the history panel and comparator can be read without changing anything, and a `history needs repair` warning never blocks play.

## Usability risks

- **Discovering the penalty after harvest** - prevention: the planting confirm shows the expected yield factor and nitrogen credit or debit; recovery: the reconciliation itemizes what happened.
- **Trusting an average over a divergent zone** - prevention: a divergent zone is named on the field card; recovery: zone history is reachable from the same strip.
- **Panicking at a missing year** - prevention: a gap is flagged as a conservative estimate; recovery: `Repair history` explains the correction and the timeline stays readable.
- **An estimated rotation effect read as settled** - prevention: preview figures are labelled `est.` and the reconciliation is the settled receipt; recovery: it explains any difference.
- **A duplicated or out-of-order entry trusted** - prevention: the timeline flags the row and the conservative estimate explains itself; recovery: repair shows the cleaned timeline with a receipt.

## Emotional experience and pacing

- **Before:** curiosity about the field's story.
- **During:** pattern reading - penalty, credit, diversity - and an intentional choice.
- **After:** understanding when the harvest writes the next line.
- **Peak and ending:** the `rotation reset` celebration after a legume breaks a corn streak is the peak; the strip adding a row and dropping the oldest is the ending.

## Juice and feedback moments

- **Rotation preview** (level 1): the chip shows green, amber or grey with the plain sentence; reduced motion: same; sound: none.
- **Rotation reset** (level 3): the field card celebrates the legume bonus and the diversity meter steps up; reduced motion: static badge and meter; sound: none.
- **Harvest reconciliation** (level 2): removal and fixation lines settle into the soil-pool change; reduced motion: final lines; sound: none.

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
- [ ] The planting confirm and harvest reconciliation share one shell, and no crop code, tool name or JSON appears on the timeline.
- [ ] The yield factor and nitrogen figures are unit-labelled and labelled `est.` before planting, and a gap is never shown as zero.
- [ ] Harvest ends in a reconciliation receipt, and the diversity meter has a text value and a table.
- [ ] 360 px has no horizontal overflow with the strip as a vertical list, axe is clean for serious/critical, and a test names "the rotation penalty is visible before the seed is booked".

## Core dependencies (out of scope)

- The rotation acceptance curve, nitrogen fixation, removal and diversity index are engine math.
- Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state.
- Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them.
