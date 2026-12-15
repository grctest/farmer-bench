# River surface right - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-02-river-surface-right.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk compares sources in a table with `Lowest tariff` and `Most reliable` badges, shows the engine's drought-adjusted source options and a per-field water service row with a refusal, curtailment and expiry, and the shared right, winterisation and burst surfaces already exist; but there is no river gauge or "below cutoff" state, no plain-language reliability, no side-by-side source cards with cents and deliverable mm on their faces, no acreage row in the dialog, and the wizard's flow estimate ignores the drought availability factor.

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
| River as a named source with flow, limit, reliability, tariff | partial | partial | no | Sources card rows carry flow, annual ML, tariff and reliability when a record publishes them (`water-desk.tsx:705-748`, `water-plan.ts:100-171`); the catalog values are 420 LPM, 80 ML, 75% and 11¢ (`catalog/data/water/water.json`) |
| Gauge and drought band | partial | partial | no | One farm-wide drought gauge from a field key (`water-desk.tsx:686-696`, `water-plan.ts:897-924`); no river level, no normal/low/critically-low band, no cutoff sentence |
| "Below cutoff" state before commit | partial | partial | no | The engine source table prints `availabilityFactor` as a percentage (`water-desk.tsx:894-898`) and the service row can say `blocked` with a reason (`:1567-1578`, `:1612-1620`); no named cutoff state on a source card |
| Source comparison with cost and reliability | partial | partial | no | One table with `Lowest tariff` and `Most reliable` badges, no per-day deliverable mm or estimated cents (`water-desk.tsx:751-830`); the wizard has two unlabelled buttons (`irrigation-pass-wizard.tsx:693-723`) |
| Acreage gate visible | no | partial | no | The engine refuses `WATER_RIGHT_ACREAGE_EXCEEDED` (`water-rights.ts:722-733`) and the service row may publish it as the next refusal (`observe-alerts.ts:3827-3848`); no row showing right acres beside field acres in the dialog |
| Right expiry, remaining ML, tariff | partial | partial | no | Rights card and renewal table (`water-desk.tsx:913-1093`), expiry badge from `rightExpiryNotice` (`water-plan.ts:630-644`), days-left badge (`water-desk.tsx:1060-1070`) |
| Setbacks from surface water | no | partial | no | Only `set_field_setbacks` (`registry/water.ts:590-709`) and the engine check at settlement (`water-rights.ts:1393-1429`); no map or dialog warning |
| Winterisation and burst for the river line | partial | partial | no | Shared panel and banner (`water-desk.tsx:1156-1277`, `:606-622`); no line names, no pre-deadline countdown |
| Receipt naming the source and settled numbers | partial | partial | no | Receipt shows only `*Cents` details (`action-dialog.tsx:883-934`); settled river totals appear in the wizard footer (`irrigation-pass-wizard.tsx:449-460`) |
| Greyed source keeps a visible reason | partial | partial | no | The engine-gate alert gives the code and reason (`irrigation-pass-wizard.tsx:479-511`); the Well/River buttons never disable with a reason (`:693-723`) |
| Labeled picker, not an id | partial | partial | no | `sourceId` options read `surface (river_surface_right)` (`entity-options.ts:339-348`), field options are ids with a kind label (`:141-156`, `:176`) |

## Gaps

- There is no river gauge: the only drought readout is one gauge fed by a field key (`water-desk.tsx:686-696`), not a river level with a band and an available share.
- The cutoff is invisible. `waterSourceDroughtAvailability` returns zero for a surface source once severity passes `0.35 + (1 − reliability) × 0.5` (`catalog/water.ts:70-78`), but the desk shows neither the severity nor the crossing, only a raw availability percentage in a secondary table (`water-desk.tsx:831-909`).
- Reliability is a bare percentage (`water-desk.tsx:730-742`); there is no "usually delivers about three years in four".
- The source cards in the wizard carry no tariff, reliability or deliverable mm (`irrigation-pass-wizard.tsx:693-723`), and the amount slider is not bounded by the lower of the two sources (`:601-628`).
- The wizard's flow estimate sums catalog reliable flow without the drought factor (`irrigation-pass-wizard.tsx:68-88`, `:151-156`), so hours-to-apply is optimistic exactly when the river is low.
- The wizard's tariff is the first matching source record's (`irrigation-pass-wizard.tsx:157-159`), not the tariff of the chosen right.
- No acreage row: right acres and field acres are never shown together before an order (`water-rights.ts:722-733`).
- No forecast chip for "river unavailable tomorrow"; the engine publishes only today's availability (`observe-alerts.ts:3807-3826`).
- No surface-water setback display or efficiency-penalty explanation in the dialog (`water-rights.ts:1412-1419`).
- The empty state offers no river-specific path ("River water is cheaper but less reliable in drought" is absent; `water-desk.tsx:708-711`).
- The right id `WR-<field>` is shown, but the right is not presented as `WR-1 - Field 3`; the field mapping exists only inside `fieldOfRight` for prefill (`water-desk.tsx:283-287`).

## Proposed UX

- **River card** beside the Well card: `🌊 River surface right · 420 LPM · 80 ML/yr · 75% reliable · 11¢/kWh` with a three-band gauge (`normal`, `low`, `critically low`), today's available share, and one plain sentence: `Low river: about 45% of normal flow. At this level the river is still delivering; it cuts off when the drought gets worse.` When below cutoff: `River below cutoff today - it delivers no water. Use the well or wait for the gauge to rise.`
- **Source comparison** as two cards, each face carrying `Deliverable today`, `Tariff`, `Reliability` and `Est. ¢ for 10 mm`; the cheaper available source is named in words (`Cheaper today: River, 22¢ less for this pass`), never colour alone. A disabled card keeps its name and prints its reason on the face.
- **Irrigation dialog**: keep Field → Amount → Review; show the binding limit as a one-line chip (`Binding: drought` / `annual limit` / `daily capacity` / `burst`), and put the acreage row `Right covers 28 ac · field 28 ac` in the Field step.
- **Deal line** on Review: `River · 10 mm · 80 kWh · 880¢ · 24 ML left after`, with the deliverable mm and the drought share marked `est.` until settled.
- **Receipt**: name the source, repeat the settled mm, litres, kWh, cents and limit after, keep `Irrigate again` / `Done`, and show the gauge delta beside it.
- **Right dossier** for `WR-1 - Field 3`: source icon, acres, limit, remaining ML, expiry with days, tariff, curtailment and priority, plus `Renew` with its price lines.
- Primary flow: Water & Energy desk → River row (band + share) → `Irrigate` → field with acreage row → amount (bounded) → two priced source cards → Review with the deal line and binding limit → confirm → receipt.

## Data and server needs

- Publish `droughtSeverity`, `availabilityFactor`, `belowCutoff` and `deliverableMmToday` per source option; the engine already computes severity and availability (`observe-alerts.ts:3807-3826`, `catalog/water.ts:63-109`).
- Add per-source `tariffCentsPerKwh`, `energyKwhPerMl`, `reliabilityPct` and `annualLimitMl` to the wizard's source options (`water-plan.ts:1044-1074`).
- Forward the right's `acres` beside the field's acres and the `WATER_RIGHT_ACREAGE_EXCEEDED` sentence into the dialog (`water-rights.ts:722-733`, `observe-alerts.ts:3325-3326`).
- Forward `curtailment.priorityYear` and the advisory risk already present in `waterService` (`observe-alerts.ts:3862-3886`).
- If a tomorrow forecast is wanted, publish the next day's severity band from the weather engine rather than guessing it in the client.

## Accessibility

- The gauge needs `aria-valuetext` with the band name and share, plus a text line; colour is never the only carrier.
- The comparison table's text summary should state the cheaper source and by how much, so a screen reader does not have to diff columns.
- Source cards are buttons with `aria-pressed`; a disabled card uses `aria-disabled` and keeps its reason in the accessible description.
- Keyboard: Tab reaches the gauge, both source cards, the amount slider (arrows and typed entry) and Confirm; Escape returns focus to the River row (`action-dialog.tsx:215-228`).
- Units on every number (`LPM`, `ML`, `¢/kWh`, `mm`, `kWh`) with tabular figures (`water-desk.tsx:761`).
- Reduced motion: the gauge does not animate; the band changes as text (`juice.ts:14-21`).
- At 360 px the two source cards stack into one card per source; Confirm and the slider thumb keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has irrigated once with the starter well right.
- **Likely misconception:** bigger flow means always available. The gauge and "about three years in four" must be visible before the first river pass.
- **First success:** open the source comparison and pick the river as the cheaper source for one small pass on a normal day.
- **Teaching order:** the gauge → the comparison → the acreage gate → the cutoff → the shared cold-season duties.
- **Safe practice:** the dialog is a dry run until Confirm (`action-dialog.tsx:433-438`), and the first river pass is small.

## Usability risks

- **Choosing the river during a cutoff** - prevention: a named `below cutoff` state on the card before commit; recovery: `Use the well` or `Wait for the gauge to rise`.
- **A field bigger than the right** - prevention: the acreage row in the Field step; recovery: `Increase acres` (not possible today, the right always covers the field) or pick another field.
- **Reading 75% as a guarantee** - prevention: plain language beside the percentage and the band; recovery: the gauge explains today's flow.
- **A greyed source with an invisible reason** - prevention: the disabled card states `annual limit used` / `below cutoff` / `burst on this line`; recovery: the other source stays selectable.
- **A drought estimate dressed as settled** - prevention: the gauge share is `est.`, the receipt is settled; recovery: the receipt repeats the delivered litres beside the estimate.

## Emotional experience and pacing

- **Before:** optimism about a big, cheap source.
- **During:** reading the gauge and weighing the drought risk against the tariff.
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

- River flow, reliability, drought cutoff and tariff are catalog and weather-engine values (`catalog/water.ts:63-109`).
- The source-selection ordering (cost, reliability, id) is engine logic (`catalog/water.ts:119-155`); the UI only explains the outcome.
- Setback distances and burst events are engine rules (`water-rights.ts:1393-1429`, `:1021-1073`).
- Crop water-stress response is engine calibration.
