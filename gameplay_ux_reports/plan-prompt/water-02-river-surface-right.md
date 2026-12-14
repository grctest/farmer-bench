# River surface right - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-02-river-surface-right.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - river records appear as source rows and in the source comparison table, but there is no river gauge, no drought-cutoff state, no acreage check before the order and no plain-language reliability, so the river reads as just another row until a pass is refused.

## What the prompt asks for

- Present the river as bigger but less reliable than the well: high flow and annual limit, lower reliability, cheaper energy.
- Make the drought cutoff tangible: a gauge, the season, and a clear "the river is low" state before the player commits.
- Teach the acreage gate: a right covers acres, and a field larger than the right is refused.
- Show surface-water setbacks and how over-application near the bank is penalised.
- Keep the `WR-<field>` right's expiry, remaining volume and energy tariff in view.
- Carry the same cold-season duties: winterisation and burst repair.
- Guided: a Water card with a River row, a River detail screen, field water chips, suggestion cards, journal and inbox receipts.
- Manual: the Water tools with an entity picker for the river right and fields.
- AI cockpit: a Water job view showing the model's source choice under drought with litres, kWh, cents and any refusal.
- Accessibility and learnability: keyboard path, text+icon drought bands, units, tabular figures, a text summary of the comparison, reduced motion, and "usually delivers about three years in four" instead of only 75%.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| River header: flow, limit, reliability, tariff, condition, status pill | partial | partial | no | `water-desk.tsx:565-608` source rows via `waterSources` (`water-plan.ts:100-171`); reliability gauge `590-602`; status is a raw record field, no `Flowing`/`Unavailable` vocabulary |
| River gauge with drought band and cutoff sentence | partial | partial | no | One farm-wide `droughtBand` gauge (`water-desk.tsx:546-556`; `water-plan.ts:819-846`) derived from field `droughtSeverity`, not from river level; no cutoff state |
| Right card `WR-<field>`: field, acres, expiry, remaining, Renew | partial | partial | no | Rights list `water-desk.tsx:694-827`; renewals table `733-825`; ids come from `permitId` (`water-rights.ts:225-250`); no renew action |
| Source comparison with cost and reliability | partial | partial | no | `water-desk.tsx:612-692`: flow, reliability, tariff, limit, `Lowest tariff`/`Most reliable` badges; no deliverable mm today, no cents for the pass |
| Acreage gate shown before refusal | no | partial | no | Engine `WATER_RIGHT_ACREAGE_EXCEEDED` (`water-rights.ts:643-780`, `736-753`); wizard `rightText` lists only ML left (`irrigation-pass-wizard.tsx:197-201`) |
| Surface-water setback | no | no | no | `fieldWaterSetbackCheck` (`water-rights.ts:1393`) is called only in the order gate (`field-work-irrigation-gates.ts:85-110`) |
| Irrigation dialog with shared preview | partial | partial | no | `irrigation-pass-wizard.tsx:275-349`; confirm opens the generic form (`226-241`, `372`) |
| Winterisation and burst on the river line | partial | partial | no | Shared card `water-desk.tsx:890-1011`; burst banner `466-482`; `repair_burst_pipe` (`infrastructure.ts:626`) |
| Journal/inbox receipt naming the source | partial | partial | partial | Journal in localStorage (`language.ts:78-152`); inbox `SessionDetail.inbox` (`protocol.ts:1250-1254`); no source-specific line |
| Rejection with next valid action | partial | partial | no | `WATER_REJECTION_SENTENCES` (`observe-alerts.ts:3097-3114`), enabling tool `3116-3127`; client shows a generic banner |
| Forecast of drought worsening | no | no | no | `TurnContext.weather.days` has 7 days (`observation.ts:1131-1153`) but the desk reads only tonight's minimum (`water-desk.tsx:357-359`) |
| AI view of the source switch and cents saved | no | no | partial | `decision-trace.ts:20-83` groups `irrigate_`/`manage_water`/`drain_` under water; raw transcript at `RunDetail.tsx:553` |
| Empty state | partial | - | - | `water-desk.tsx:568-571` "No well, river or pivot sources reported." |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- No gauge: the only drought display is a farm-wide percentage derived from `droughtSeverity` (`water-plan.ts:819-846`), so the river's own level, band and cutoff are invisible.
- The engine cuts surface supply to zero at `0.35 + (1 - reliability) * 0.5` drought severity (`catalog/water.ts:66-85`), but the UI neither explains that threshold nor greys the river when it binds; `waterSources` status comes only from record fields (`water-plan.ts:144-148`).
- The client re-reads flow, limit and tariff from record fields (`water-plan.ts:124-143`) instead of the engine's drought-adjusted source rows published in `waterBudget.sources` (`observe-alerts.ts:3296-3352`), so the comparison never shows the drought cut.
- Acreage: the wizard knows `field.acres` and the right's acres (`right.acres` in `water-rights.ts:643-780`) but shows only remaining ML, so the first acreage refusal is a surprise (`irrigation-pass-wizard.tsx:197-201`).
- Reliability is a bare `75%` in the comparison table (`water-desk.tsx:666-668`); the prompt's "about three years in four" phrasing is absent (same for every source).
- Surface-water setback is enforced silently at order time; the ditch/bank distance and the runoff routing consequence are never shown (`water-rights.ts:1393-1425`).
- No `WR-<field>` dossier: the rights list shows id, remaining, acres, expiry, limit and used (`water-desk.tsx:703-731`) but not the field, the source kind, or a renewal action.
- Winterisation rows are heuristic record matches (`water-plan.ts:366-434`), not the engine's per-line list, so the river line is not distinguishable from the well.
- No suggestion card or forecast line for "the river is running high - irrigate the north field cheaply"; `suggestions.ts` has no water suggestions.
- AI cockpit groups the calls by domain but never shows the chosen source or the cents saved or lost (`decision-trace.ts:20-83`).

## Proposed UX

- **River card (Water desk, Sources section):** a gauge strip with band words `normal`, `low`, `critically low` plus an icon, today's available share, and one sentence: "Dry spell: the river is delivering about 60% of normal today; it shuts off entirely in a severe drought." When below cutoff the card says so and offers `Use the well` or `Wait for the gauge to rise`.
- **Source comparison, one row per source:** deliverable mm today, reliability as words + %, tariff, and estimated cents for the current pass; the cheaper row is named "Cheaper today" in text, not only colour.
- **Irrigation dialog:** source buttons carry the same three numbers; a disabled source states its reason inline; a note names which limits bind (annual, daily, drought, burst).
- **Right card `WR-<field>`:** field chip, "40 of 55 acres covered" with a red excess when the field is bigger, expiry as year and days, remaining ML, and `Renew`.
- **Setback strip:** distance to the river/ditch and the rule in words ("within 10 m of surface water: keep the pass under 20 mm or runoff routes to the ditch"), with the efficiency penalty stated.
- **Field chip:** droplet with "10 mm · 1.2 ML left" or "No river right".
- **Winterisation:** the shared panel gains a per-line row for the river intake and pivot so the season close-out is visible per line.
- Primary flow: Water card -> River row -> gauge -> `Irrigate` -> wizard (field, mm, source) -> comparison -> preview -> confirm -> journal line naming the source.

## Data and server needs

- Surface `waterBudget.sources` (`observe-alerts.ts:3296-3352`) in the typed desk so the gauge and comparison read the engine's `availabilityFactor`, `reliableFlowLpm` and `costCentsPerMl` instead of re-parsing records.
- Read `waterService` per field (`observe-alerts.ts:3391-3440`) for `sourceId`, `reliabilityPct`, `nextRejectionCode` and `nextRejectionReason`.
- Add a typed `water` block to `DeskViews` (`protocol.ts:931-962`); `TurnContext.fields` is still `unknown[]` (`protocol.ts:1199`).
- Extend the irrigation preview details (`protocol.ts:1240-1248`) with source, deliverable mm, acres vs permitted acres, kWh and cents (`preview-details.ts:17-75` already flattens tool data).
- Use the 7-day `weather.days` forecast (`observation.ts:1131-1153`) for a "river falling tomorrow" line, labelled advisory.
- Keep `droughtSeverity` an advisory projection like `waterBudget.irrigationWindowAdvice` (`observe.ts:3529`).

## Accessibility

- Keyboard: Water card -> river row -> source comparison -> wizard source buttons -> confirm; `fb-focus` rings and the dialog focus trap (`action-dialog.tsx:64`).
- Drought bands always carry a word and an icon beside the gauge colour (`MetricGauge` label + value, `water-desk.tsx:546-556`).
- The comparison has a one-line text summary ("River is cheaper by 120¢ today; the well is more reliable") for screen readers and colour-blind players.
- Units and `tabular-nums` on every figure (comparison table `water-desk.tsx:621`).
- Reduced motion: the gauge does not animate; band changes are instant text swaps.
- Plain-language glosses for LPM, ML, kWh and "cutoff" in the glossary (`glossary.ts` has no water entries today).

## Player mental model and learnability

- **Prerequisites:** the student learned the well basics in the first irrigation tutorial.
- **Likely misconception:** a bigger flow means always available. The gauge card and "usually delivers about three years in four" must show the drought risk before the first river purchase.
- **First success:** open the comparison and pick the river as the cheaper source for one small pass on a normal day.
- **Teaching order:** the gauge, the comparison, the acreage gate, the drought cutoff, then the shared cold-season duties.
- **Safe practice:** the comparison is read-only until confirm, and the first river pass is small (`mm` starts at 12, `irrigation-pass-wizard.tsx:117`).

## Usability risks

- **Choosing the river during a cutoff** - prevention: a `below cutoff` state on the gauge and the source button before commit; recovery: `Use the well` or wait, using the engine's own sentence.
- **A field bigger than the right** - prevention: acres vs field size in the wizard and right card; recovery: increase acres or pick another field.
- **Reading reliability as a guarantee** - prevention: words beside the percentage; recovery: the gauge explains today's flow.
- **Forgetting the river line in winterisation** - prevention: the same countdown and per-line checklist; recovery: repair from the burst banner.

## Emotional experience and pacing

- **Before:** optimism about a big, cheap source.
- **During:** reading the gauge, a little caution about the drought.
- **After:** clever satisfaction from switching on the right day; honesty when the river is low.
- **Peak and ending:** moving a field to the river just before a drought bites is the peak; the winterised river line is the ending. Remove regret from an unavailable source by explaining it first.

## Juice and feedback moments

- **Source comparison opens** (level 1): the two columns fill with tariff and reliability and the cheaper one is named in words; reduced motion: same; sound: none.
- **River pass settles** (level 2): the gauge drops a notch and the energy receipt posts; reduced motion: instant values; sound: water, opt-in.
- **Drought band worsens** (level 1): the band swaps with a plain sentence; reduced motion: same; sound: none.
- **Winterisation done** (level 2): the season's river line row flips to done and the progress bar completes; reduced motion: instant; sound: none.

## Open questions

- After one pass, does the river feel meaningfully different from the well?
- Is the drought forecast early enough to change a decision, given weather only projects 7 days?
- How do we teach the acreage gate before the first refusal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The river's size and reliability advantage over the well is shown before purchase.
- [ ] The drought state and today's deliverable water are visible before confirming.
- [ ] A field larger than the right's acres is refused with the acreage and the fix.
- [ ] Energy cost in cents is shown before every pass.
- [ ] The cheaper source for the current day is identified with a reason.
- [ ] A burst pipe blocks and can be repaired from the banner.
- [ ] A rejected pass changes nothing.

## Core dependencies (out of scope)

- River flow, reliability, drought cutoff and tariff are catalog and weather-engine values (`catalog/water.ts:66-116`).
- Source ordering (cost, reliability, id) is engine logic (`catalog/water.ts:120-155`); the UI only explains the outcome.
- Setback distances and burst events are engine rules (`water-rights.ts:951-1100`, `1393`).
- Crop water-stress response is engine calibration.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - No gauge: the only drought display is a farm-wide percentage derived from `droughtSeverity` (`water-plan.ts:819-846`), so the river's own level, band and cutoff are invisible. - still open
  - The engine cuts surface supply to zero at `0.35 + (1 - reliability) * 0.5` drought severity (`catalog/water.ts:66-85`), but the UI neither explains that threshold nor greys the river when it binds; `waterSources` status comes only from record fields (`water-plan.ts:144-148`). - still open
  - The client re-reads flow, limit and tariff from record fields (`water-plan.ts:124-143`) instead of the engine's drought-adjusted source rows published in `waterBudget.sources` (`observe-alerts.ts:3296-3352`), so the comparison never shows the drought cut. - still open
  - Acreage: the wizard knows `field.acres` and the right's acres (`right.acres` in `water-rights.ts:643-780`) but shows only remaining ML, so the first acreage refusal is a surprise (`irrigation-pass-wizard.tsx:197-201`). - still open
  - Reliability is a bare `75%` in the comparison table (`water-desk.tsx:666-668`); the prompt's "about three years in four" phrasing is absent (same for every source). - still open
  - Surface-water setback is enforced silently at order time; the ditch/bank distance and the runoff routing consequence are never shown (`water-rights.ts:1393-1425`). - still open
  - No `WR-<field>` dossier: the rights list shows id, remaining, acres, expiry, limit and used (`water-desk.tsx:703-731`) but not the field, the source kind, or a renewal action. - still open
  - Winterisation rows are heuristic record matches (`water-plan.ts:366-434`), not the engine's per-line list, so the river line is not distinguishable from the well. - still open
  - No suggestion card or forecast line for "the river is running high - irrigate the north field cheaply"; `suggestions.ts` has no water suggestions. - still open
  - AI cockpit groups the calls by domain but never shows the chosen source or the cents saved or lost (`decision-trace.ts:20-83`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
