# River surface right - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/water-02-river-surface-right.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Water desk compares sources in a table with `Lowest tariff` and `Most reliable` badges (`water-desk.tsx:783-831`), prints the engine's drought-adjusted flow, tariff per ML, reliability and availability per catalog source (`:833-911` from `water-plan.ts:1046-1076`), shows a per-field water service row with source, tariff, reliability, curtailment, expiry and the engine's next refusal (`water-desk.tsx:1563-1637`), and the shared right, winterisation and burst surfaces exist. One thing moved: the wizard's flow estimate now reads the engine's drought-adjusted `reliableFlowLpm` from `waterBudget.sources` (`irrigation-pass-wizard.tsx:70-90`, `observe-alerts.ts:3492`) instead of catalog design flow, and its comparison table renders those drought-adjusted engine values (`irrigation-pass-wizard.tsx:760-822`). Still missing: a river gauge with normal/low/critically-low bands and a named below-cutoff state, plain-language reliability, source cards carrying cents, deliverable mm and reliability on their faces, an acreage row in the dialog, a surface-water setback warning, and a `WR-1 - Field 3` identity. The Well/River choice also changes only the estimate: `irrigate_field` takes no source argument (`field-work.ts:470-488`).

## What the prompt asks for

- Present the river as bigger but less reliable: high flow and annual limit, lower reliability, cheaper energy.
- Make the drought cutoff tangible: gauge, season and a clear "the river is low" state before committing.
- Teach the acreage gate: a right covers acres and a bigger field is refused.
- Show surface-water setbacks and the penalty for over-application near the river.
- Keep the `WR-<field>` right's expiry, remaining volume and tariff in view.
- Carry the same cold-season duties: winterisation and burst repair.
- Provide a River header, gauge card, right card, source comparison, irrigation dialog, setback map and empty state.
- Preview deliverable mm, litres, kWh, cents, annual limit after, drought availability and the gauge's reliable flow.
- Name the source in the journal line and receipt, and keep the receipt until dismissed.
- Warn on band worsening, forecast unavailability, near-limit, acreage mismatch, winterisation, burst, saturation and setback.
- Never hide that the river is cheaper per kWh but may deliver nothing in a severe drought; every greyed source states why.
- Bound the amount by the lower of the two sources' deliverable mm and default to the cheaper source's suggestion.
- Pick the right and field by name (`WR-1 - Field 3`), never by typed id.

## Current UX support

Legend: yes = the surface does the player-facing job today; partial = something adjacent exists but the job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| River as a named source with flow, limit, reliability, tariff | partial | partial | no | A river row appears only when an entity record is river-ish (`water-plan.ts:117-123`); the engine source table lists both catalog sources with flow, tariff per ML, reliability and availability (`water-desk.tsx:833-911`); catalog values are 420 LPM, 80 ML, 75% and 11¢ (`catalog/data/water/water.json:15-25`). |
| Gauge and drought band | partial | partial | no | One farm-wide drought gauge from whichever field key matches (`water-desk.tsx:688-698`, `water-plan.ts:899-926`); no river level, no normal/low/critically-low band, no cutoff sentence. |
| "Below cutoff" state before commit | partial | partial | no | The engine source table prints `availabilityFactor` as a percentage (`water-desk.tsx:896-900`); the cutoff is `0.35 + (1 − reliability) × 0.5` (`catalog/water.ts:76-78`); the service row can say `blocked` with a next refusal (`water-desk.tsx:1569-1580`, `:1614-1622`); no source card carries a named cutoff state. |
| Source comparison with cost and reliability | partial | partial | no | Desk comparison with `Lowest tariff` / `Most reliable` badges (`water-desk.tsx:783-831`) and the engine table (`:833-911`); the wizard has a drought-adjusted comparison table (`irrigation-pass-wizard.tsx:760-822`) but its source buttons are bare (`:699-729`); no deliverable mm and no estimated cents. |
| Acreage gate visible | no | partial | no | The engine refuses `WATER_RIGHT_ACREAGE_EXCEEDED` (`water-rights.ts:797-808`) and the service row may publish it as the next refusal (`observe-alerts.ts:3821-3840`); no row shows right acres beside field acres in the dialog. |
| Right expiry, remaining ML, tariff | partial | partial | no | Rights card (`water-desk.tsx:915-1095`); expiry badge from the year index (`water-plan.ts:632-646`, `water-desk.tsx:933-936`); the renewal table's days-left badge (`water-desk.tsx:1062-1071`) only appears if a record publishes a days-left key, which the engine does not (`water-plan.ts:548-620`). |
| Setbacks from surface water | no | partial | no | Only the `set_field_setbacks` form (`registry/water.ts:592-711`) and an order-time warning (`field-work-irrigation-gates.ts:79-136`); the field observation publishes no distances; engine check `water-rights.ts:1456-1492`. |
| Winterisation and burst for the river line | partial | partial | no | Shared frost/watch panel and checklist (`water-desk.tsx:1158-1279`) and the burst banner (`:608-624`); no line names, no pre-deadline countdown, no repair window. |
| Receipt naming the source and settled numbers | partial | partial | no | The shared receipt stage exists (`action-dialog.tsx:492-505`, `:1043-1134`) but keeps only settlement-shaped keys (`settlement-preview.ts:37-50`, `:63-64`), so the source and `volumeMl`/`energyKwh` are absent; the wizard footer shows per-field settled totals (`irrigation-pass-wizard.tsx:429-467`). |
| Greyed source keeps a visible reason | partial | partial | no | The engine-gate alert gives code, reason and enabling action (`irrigation-pass-wizard.tsx:485-517`); the Well/River buttons never disable with a reason (`:699-729`). |
| Labeled picker, not an id | partial | partial | no | Source options read `surface (river_surface_right)` (`entity-options.ts:341-350`); field options are bare ids (`:176`). |

## Gaps

- There is no river gauge: the only drought readout is one farm-wide gauge fed by a field key (`water-desk.tsx:688-698`, `water-plan.ts:899-926`), not a river level with a band and an available share. Its label prints the raw key (`Drought · droughtSeverity`, `water-desk.tsx:690`).
- The cutoff is invisible. `waterSourceDroughtAvailability` zeroes a surface source once severity passes `0.35 + (1 − reliability) × 0.5` (`catalog/water.ts:63-79`), but the desk shows only a raw availability percentage in the engine table (`water-desk.tsx:896-900`); `waterService.droughtSeverity` is published (`observe-alerts.ts:3876`) and never shown as a severity or a crossing.
- Reliability is a bare percentage (`water-desk.tsx:732-744`, `:807-811`); there is no "usually delivers about three years in four".
- The source cards in the wizard carry no tariff, reliability or deliverable mm (`irrigation-pass-wizard.tsx:699-729`), and the amount slider is not bounded by the lower of the two sources (`:607-633`).
- The wizard's flow estimate now reads the drought-adjusted `reliableFlowLpm` (`irrigation-pass-wizard.tsx:70-90`, `observe-alerts.ts:3492`) - fixed - but its fallback still sums design-record LPM (`irrigation-pass-wizard.tsx:153-158`).
- The wizard's tariff is the first matching source record's (`irrigation-pass-wizard.tsx:159-161`), not the chosen source option's, and the source option only publishes cents per ML (`water-plan.ts:1046-1076`).
- No acreage row: right acres and field acres are never shown together before an order (`water-rights.ts:797-808`).
- No forecast chip for "river unavailable tomorrow"; the engine publishes only today's availability (`observe-alerts.ts:3487-3495`).
- No surface-water setback display or efficacy-factor explanation in the dialog (`water-rights.ts:1456-1492`).
- The empty state offers no river-specific path: "No well, river or pivot sources reported" (`water-desk.tsx:710-713`).
- The right id `WR-<field>` is shown, but the right is never presented as `WR-1 - Field 3`; the field mapping exists only inside `fieldOfRight` for prefill (`water-desk.tsx:285-289`).
- (new) The source choice is driven by the existence of well/river entity records (`irrigation-pass-wizard.tsx:147-151`), not by the right the field holds; a player with only a surface right and no river record never sees the River option.
- (new) The Well/River buttons imply a choice the engine does not take: `irrigate_field` has no source input, so the buttons change only the estimate (`field-work.ts:470-488`, `irrigation-pass-wizard.tsx:150-161`).
- (new) `droughtBand` relabels a 0-1 `droughtSeverity` as `100 − value` "% of normal" (`water-plan.ts:911-925`); that is a heuristic, not a measured river level.

## Proposed UX

- **River card** beside the Well card: `🌊 River surface right · 420 LPM · 80 ML/yr · 75% reliable · 11¢/kWh` with a three-band gauge (`normal`, `low`, `critically low`), today's available share, and one plain sentence: `Low river: about 45% of normal flow. At this level the river is still delivering; it cuts off when the drought gets worse.` When below cutoff: `River below cutoff today - it delivers no water. Use the well or wait for the gauge to rise.`
- **Source comparison** as two cards, each face carrying `Deliverable today`, `Tariff`, `Reliability` and `Est. ¢ for 10 mm`; the cheaper available source is named in words (`Cheaper today: River, 22¢ less for this pass`), never colour alone. A disabled card keeps its name and prints its reason on the face.
- **Irrigation dialog**: keep Field → Amount → Review; show the binding limit as a one-line chip (`Binding: drought` / `annual limit` / `daily capacity` / `burst`), and put the acreage row `Right covers 28 ac · field 28 ac` in the Field step.
- **Deal line** on Review: `River · 10 mm · {kWh} kWh · {¢} · 24 ML left after`, with deliverable mm and the drought share marked `est.` until settled.
- **Receipt**: name the source, repeat the settled mm, litres, kWh, cents and limit after, keep `Do another` / `Done`, and show the gauge delta beside it.
- **Right dossier** for `WR-1 - Field 3`: source icon, acres, limit, remaining ML, expiry with days, tariff, curtailment and priority, plus `Renew` with its price lines.
- Primary flow: Water desk → River row (band + share) → `Irrigate` → field with acreage row → amount (bounded) → two priced source cards → Review with the deal line and binding limit → confirm → receipt.

## Data and server needs

- Publish `droughtSeverity`, `availabilityFactor`, `belowCutoff` and `deliverableMmToday` per source option; severity and availability are already computed (`observe-alerts.ts:3483-3495`, `catalog/water.ts:63-109`).
- Add `tariffCentsPerKwh`, `energyKwhPerMl`, `reliabilityPct` and `annualLimitMl` to the wizard's source options (`water-plan.ts:1046-1076`); `get_water_status` already computes `settledCostCentsPerMl` and `pumpEfficiency` (`registry/water.ts:161-189`).
- Forward the right's `acres` beside the field's acres and the `WATER_RIGHT_ACREAGE_EXCEEDED` sentence into the dialog (`water-rights.ts:797-808`, `observe-alerts.ts:3324-3325`).
- Forward `curtailment.priorityYear` and the advisory risk already present in `waterService` (`observe-alerts.ts:3854-3857`, `:3877`).
- If a tomorrow forecast is wanted, publish the next day's severity band from the weather engine rather than guessing it in the client.

## Accessibility

- The gauge needs `aria-valuetext` with the band name and share, plus a text line; colour is never the only carrier (`game-ui.tsx:190-198` is the pattern to reuse).
- The comparison table's text summary should state the cheaper source and by how much, so a screen reader does not have to diff columns.
- Source cards should be buttons with `aria-pressed`; a disabled card uses `aria-disabled` and keeps its reason in the accessible description (`irrigation-pass-wizard.tsx:699-729` currently has neither).
- Keyboard: Tab reaches the gauge, both source cards, the amount slider (arrows and typed entry) and Confirm; Escape returns focus to the River row (`action-dialog.tsx:166`, `:262-271`).
- Units on every number (`LPM`, `ML`, `¢/kWh`, `mm`, `kWh`) with tabular figures (`water-desk.tsx:763`, `:1444`).
- Reduced motion: the gauge does not animate; the band changes as text (`global.css:216-231`, `juice.ts:11-16`).
- Action buttons use `size="sm"` = 28 px (`button.tsx:25`), below the 44 px target the prompt asks for.
- At 360 px the tables sit in `overflow-auto` (`water-desk.tsx:762`, `:840`, `:1443`) and scroll horizontally rather than stacking into cards. No axe run was made in this audit (static reading only).

## Player mental model and learnability

- **Prerequisites:** the student has irrigated once with the starter well right.
- **Likely misconception:** bigger flow means always available. The gauge and "about three years in four" must be visible before the first river pass.
- **First success:** open the source comparison and pick the river as the cheaper source for one small pass on a normal day.
- **Teaching order:** the gauge → the comparison → the acreage gate → the cutoff → the shared cold-season duties.
- **Safe practice:** the dialog is a dry run until Confirm (`action-dialog.tsx:424-428`), and the first river pass is small.

## Usability risks

- **Choosing the river during a cutoff** - prevention: a named `below cutoff` state on the card before commit; recovery: `Use the well` or `Wait for the gauge to rise`.
- **A field bigger than the right** - prevention: the acreage row in the Field step; recovery: `Increase acres` (not possible today, the right always covers the field) or pick another field.
- **Reading 75% as a guarantee** - prevention: plain language beside the percentage and the band; recovery: the gauge explains today's flow.
- **A greyed source with an invisible reason** - prevention: the disabled card states `annual limit used` / `below cutoff` / `burst on this line`; recovery: the other source stays selectable.
- **A drought estimate dressed as settled** - prevention: the gauge share is `est.`, the receipt is settled; recovery: the receipt repeats the delivered litres beside the estimate.

## Emotional experience and pacing

- **Before:** optimism about a big, cheap source.
- **During:** reading the gauge and weighing drought risk against the tariff.
- **After:** clever satisfaction from switching on the right day, or honesty when the river is low.
- **Peak and ending:** moving a field to the river just before the drought bites is the peak; the winterised river line is the ending. Remove regret from an unavailable source by explaining it before the click.

## Juice and feedback moments

- **Source comparison opens** (level 1): the two cards fill with tariff, reliability and deliverable mm, and the cheaper one is named in words; reduced motion: same; sound: none.
- **River pass settles** (level 2): the gauge drops a notch, the energy receipt posts and the field water bar rises; reduced motion: instant values; sound: water, opt-in.
- **Drought band worsens** (level 1): the band text changes with one plain sentence; reduced motion: same; sound: none.
- **Winterised** (level 2): the season's river line row flips to done; reduced motion: instant; sound: none.

## Open questions

- After one pass, does the river feel meaningfully different from the well, or do the two blur?
- Is the drought forecast early enough to change a decision, or does it only explain the refusal?
- How do we teach the acreage gate before the first refusal when the engine always sizes the right to the field?

## Acceptance criteria

- [ ] A student can buy a river right and irrigate a field without reading JSON or a tool name.
- [ ] The river's size and reliability advantage over the well are shown before purchase.
- [ ] The drought state and its effect on today's water are visible before confirming.
- [ ] A field larger than the right's acres is refused with the acreage and the fix.
- [ ] Energy cost in cents is shown before every pass.
- [ ] The cheaper source is identified for the current day with a reason.
- [ ] A burst pipe blocks and can be repaired from the banner.
- [ ] The pass appears in the journal/inbox and can be inspected from the river screen.
- [ ] A rejected pass changes nothing.
- [ ] No raw tool name, JSON or right id appears on a player surface; the right is a labelled picker (`WR-1 - Field 3`) and ids live only in hover titles.
- [ ] The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted; a test names that the slider cannot exceed the drought-limited maximum.
- [ ] The pass ends on a receipt stage naming the source and the settled litres, kWh and cents; the receipt is a live region.
- [ ] Every greyed source states its reason in text, not only a dimmed colour; a test names that a below-cutoff river is disabled with a visible reason.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- River flow, reliability, drought cutoff and tariff are catalog and weather-engine values (`catalog/water.ts:63-109`, `catalog/data/water/water.json`).
- The source-selection ordering (cost, reliability, id) is engine logic (`catalog/water.ts:119-155`); the UI only explains the outcome.
- Setback distances and burst events are engine rules (`water-rights.ts:1456-1492`, `:1030-1204`).
- Crop water-stress response is engine calibration.
