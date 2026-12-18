# Feedlot cattle - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/02-feedlot-cattle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the feedlot pen page carries a ration card with completeness, missing components and a post-hoc switch notice, reserve meters, a batch finish panel with weight and market readiness, grazing/heat rows and an ordered sale gate. The prompt's core verb - mixing or switching a ration with the gain penalty beside the button - still does not exist in the Guided catalogue, and the pen's own condition, manure and ammonia readouts, though computed by the engine, still never reach the player. This pass confirmed no targeted fix to the feedlot gaps: the changes in the working tree are shared components (a `Clock` countdown, a `ToolReceipt`) and a night-keyed disposal ledger, not pen-condition or ration surfaces.

## Since the last report

- **Remains** - no ration-mixing verb. `feed` is still the only pen feed action (`action-catalog.ts:392-400`), and its form has no component inputs, phase need or defaults (`action-fields.ts:1176-1179`; `manage_livestock` metadata covers only head, headCount and housing, `action-fields.ts:846-856`), even though the engine accepts `components`, `rationId` and `transitionDays` (`registry-livestock.ts:589-696`).
- **Remains** - the phase switch is a read-only warning notice after the fact (`animals-desk.tsx:647-659`); nothing previews the gain penalty (`rationSwitchPenalty` `livestock-ration.ts:444`) before the switch.
- **Partly fixed** - "Clean a feedlot pen" is a Guided procedure verb (`action-catalog.ts:150-154`) wired to the paid pen remediation (`livestock-husbandry.ts:2131-2164`; tool wiring `registry-livestock.ts:3410-3463`), but the pen page still shows no pen condition, manure or ammonia, so the player cannot see why to use it (`BatchPanel` `animals-desk.tsx:1341-1386`).
- **Remains** - `penConditionBand` is computed for feedlot herds (`observe-views.ts:4234-4241`) but is not declared on `HerdObservation` (`observe.ts:1402`) and is not read by `HerdSnapshot` (`herd-plan.ts:36-75`) or `herdSections` (`herd-plan.ts:229-335`): runtime data with no typed path to the UI.
- **Remains** - the thermal rows show THI, wind chill, threshold and danger flags (`animals-desk.tsx:1763-1820`) but no shelter/shade/water mitigation state, although `shelterKind` and `heaterEffective` are published (`observe.ts:1414`, `observe.ts:1431`) and unread by the desk.
- **Remains** - no processor queue or slot picker. `send_to_processing` still asks for a raw pickup day (`action-fields.ts:910-920`) while capacity, the slot ledger and the late window live engine-side (`livestock-processing.ts:51-163`, `livestock-processing.ts:807`).
- **Remains** - the sale gate still marks certificate, traceability and buyer test "Not checked" (`herd-plan.ts:892-913`; label `sale-gate-banner.tsx:27`), and disposal compounding still appears only as a nominal Market slice (`market-desk.tsx:1339-1343`).
- **Remains** - the "Clean a feedlot pen" verb is reachable from the desk's Guided care wizard (`animal-care-wizard.tsx:32-37`; rendered `animals-desk.tsx:3234-3247`), but the pen page has no button for it, so the action and the condition it fixes live on different screens.
- **Newly found** - the Batch tab hint promises "Average weight, market readiness and pen conditions" (`herd-plan.ts:1008-1012`), but `BatchPanel` shows only average weight, market readiness, product units and feed/water days (`animals-desk.tsx:1341-1386`); the pen-condition half of the hint is unfulfilled.
- **Newly found** - processor pickup risk and the next pickup date are computed for `get_herd_status` (`foundation.ts:348-367`, `foundation.ts:697-706`; typed `observe.ts:1448`) but no desk card or client readout consumes them.

## What the prompt asks for

- See the baseline: head, average weight, days on feed, phase, ration components, bunk and trough space, water reserve, pen condition, density against the cap, manure load, thermal band, programme coverage, withdrawal and quarantine.
- Name the trigger: an incomplete or wrongly mixed ration, an abrupt phase switch, a frozen or empty trough, an overdense pen, a heat or cold spell with no shelter or mitigation, skipped manure removal, a missed health task or an untreated sick steer.
- Feel the first effect: intake factor, reserve share, pen condition, health, respiratory severity and treatment stamps change before any death.
- Watch it compound: gain loss, worse feed conversion, condition drift, pen and manure decay, disease progression and withdrawal days under clear bounds.
- See it spread: one respiratory case reaching pen-mates through the shared bunk, water point, manure and crew; a sick pen stalling the processing load.
- Find it after the year boundary: health, weight, disease severity, quarantine, withdrawal, pen and manure state, test results and removal history.
- Act on the first warning: cause, severity, affected ids, deadline and enabling action before the loss is irreversible.
- Recover at a real cost: correct the ration, restore water, thin, clean, mitigate heat or cold, treat with withdrawal, quarantine, dispose - charged once and bounded.
- Face the processor: an underweight, sick, withdrawn or late load is refused or discounted; a double-booked slot is a coded refusal, not a silent overwrite.
- Reconcile: head removed, graded-carcass lot provenance, commission and yardage, cash, receivables, disposal cost and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pen baseline: head, weight, phase, condition, reserves | partial | partial | no | `SpeciesHeader` `animals-desk.tsx:779-803`; feedlot header facts `herd-plan.ts:1930-1946`; `BatchPanel` `animals-desk.tsx:1341-1386` |
| Ration components against the phase need | partial | partial | no | `RationCard` `animals-desk.tsx:567-666`; `rationReadout` `herd-plan.ts:1505-1557`; `rationLines` `herd-plan.ts:1560-1632`; engine `evaluateRation` `livestock-ration.ts:195` |
| Phase switch penalty before commit | partial | partial | no | Post-hoc notice `animals-desk.tsx:647-659`; `rationSwitchPenalty` `livestock-ration.ts:444`; no mix verb `action-catalog.ts:392-400` |
| Feed and water reserve days | yes | partial | partial | `herdReserveMeters` `herd-plan.ts:499-548`; `ReserveMeters` `animals-desk.tsx:527-564` |
| Bunk and trough space | partial | no | no | Bunk row `herd-plan.ts:1625-1630`; `assessBunkSpace` `livestock-ration.ts:731`; `BUNK_CM_PER_HEAD` `livestock-ration.ts:707` |
| Pen condition, manure and ammonia | no | partial | no | `penConditionBand` `livestock-husbandry.ts:1844-1855`; gain bands `livestock-husbandry.ts:1830-1837`; ammonia `livestock-husbandry.ts:1888-1926`; remediation `livestock-husbandry.ts:2140-2164`; computed `observe-views.ts:4234-4241` |
| Thermal band and mitigation | partial | no | no | THI, chill, danger `GrazingPanel` `animals-desk.tsx:1763-1820`; `shelterKind`/`heaterEffective` published `observe.ts:1414`, `observe.ts:1431`, unread |
| Health board: respiratory severity, quarantine | partial | partial | no | Disease chip `animals-desk.tsx:2257-2261`; `advanceHerdDisease` `livestock-disease.ts:188`; `AlertBlock` `animals-desk.tsx:1831-1851` |
| Spread panel | no | no | no | `withinHerdContactFactor` `livestock-disease.ts:48-71`; `neighbourIntroductionMultiplier` `livestock-disease.ts:408` |
| Processor queue and slot booking | partial | partial | no | `send_to_processing` form `action-fields.ts:910-920`; capacity `livestock-processing.ts:51-163`; slots `livestock-processing.ts:807`; no queue card |
| Sale gate and grade estimate | partial | partial | partial | `saleGate` `herd-plan.ts:855-918`; `SaleGateBanner` `sale-gate-banner.tsx:48-141`; `beefCarcassGrade` `livestock-processing.ts:296` |
| Disposal and deadstock | no | partial | no | `disposalClock` `livestock-husbandry.ts:1446-1506`; `disposalCompoundingPreview` `livestock-husbandry.ts:1588-1622`; Market slice `market-desk.tsx:1339-1343` |
| Year-boundary carry-over visible | no | no | no | History is current linked records only `animals-desk.tsx:2130-2136` |
| Receipt and reconciliation | partial | partial | no | `ToolReceipt` `action-dialog.tsx:1082-1094`; "Do another" `action-dialog.tsx:1128-1130`; settlement ticket `action-dialog.tsx:1136-1160` |

## Gaps

- The ration card cannot mix. It shows completeness, missing components and the switch clock (`animals-desk.tsx:609-660`), but the only button is "Feed herd" (`animals-desk.tsx:579-597`); the engine already accepts components, a ration id and transition days (`registry-livestock.ts:589-696`).
- The phase need is not beside each component. `rationLines` prints the component list as one comma-joined string plus a single "Ration output %" (`herd-plan.ts:1560-1590`); there is no per-component need, no forage/grain split and no pre-switch penalty.
- Pen condition is computed and published but discarded: `penConditionBand` at `observe-views.ts:4234-4241` is absent from the observation type (`observe.ts:1402`) and from every desk panel; ammonia exists only as an engine penalty message (`livestock-husbandry.ts:523-532`).
- The paid remediation has no readout to act on. The fee is fixed at $35 (`livestock-husbandry.ts:2131`), the action exists (`action-catalog.ts:150-154`), but the pen page never says the pen is muddy or what cleaning will restore (`PEN_REMEDIATION_BEDDING_PCT` `livestock-husbandry.ts:2133`).
- Thermal mitigation is unrepresentable: the panel reads weather indices (`animals-desk.tsx:1763-1820`) but not shade, shelter, ventilation or heated water, though the observation carries shelter and heater state (`observe.ts:1414`, `observe.ts:1431`).
- Respiratory spread has no surface: severity is one chip (`animals-desk.tsx:2257-2261`) and the contact maths stays engine-side (`livestock-disease.ts:48-71`).
- The processor queue does not exist in the UI. Capacity and the slot ledger are engine-side (`livestock-processing.ts:51-163`, `livestock-processing.ts:807`); the player sees a pickup-day number field (`action-fields.ts:910-920`), and even the pickup risk the tool computes (`foundation.ts:348-367`) is not shown.
- The sale gate is honest about what it cannot prove (`herd-plan.ts:892-913`), but that leaves three of six rows "Not checked" with no grade or price estimate for the pen.
- No trend anywhere: `MetricGauge` draws one value and one bar (`game-ui.tsx:138-207`), so intake, condition and disease severity have no slope.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the feedlot card -> Herd page. The card keeps species, head, weight and at most one care badge (`animals-desk.tsx:3031-3145`).
- **Ration card, rebuilt:** one row per component with kg/head/day, the phase need beside it, a bounded stepper, and the mix defaulted to the current ration. Put the switch penalty in dollars and gain beside the Mix button, sourced from `rationSwitchPenalty` (`livestock-ration.ts:444`). Reuse `RationCard` (`animals-desk.tsx:567-666`) and `rationLines` (`herd-plan.ts:1560-1632`).
- **Pen card:** condition band, bedding %, manure load, ammonia ppm with its health threshold, and a "Clean pen - $35" button that previews the band after (`livestock-husbandry.ts:1830-1926`, `livestock-husbandry.ts:2140-2164`).
- **Thermal card:** today's band, whether shade, shelter, ventilation and heated water are active, and the microclimate action for the current band (`livestock.ts:97`).
- **Health board:** respiratory cases with severity, the treatment log, withdrawal countdown, quarantine, and a spread panel naming pen-mates, bunk, water point, manure and crew with the path.
- **Processor queue:** booked slots, remaining capacity, the minimum/maximum weight band, the pickup risk and the late-sale discount in dollars, plus a slot picker that lists a booked slot as disabled with its booking (`livestock-processing.ts:807`, `livestock-processing.ts:966-1023`).
- **Sale gate:** the estimate labeled "estimate until the processor ticket", the deductions, the refusal code in words and the release action as a button (`herd-plan.ts:855-918`, `sale-gate-banner.tsx:48-141`).
- **Disposal card:** uncollected head, tonight's compounding charge and the next step (`livestock-husbandry.ts:1588-1622`).
- **Receipt:** a ration switch, a treatment and a delivery each end on a receipt with the cost, withdrawal started and pen state after; keep "Do another" (`action-dialog.tsx:1128-1130`).

## Data and server needs

- Add `penConditionBand`, bedding condition, manure load and ammonia to `HerdObservation`/`HerdDetailView` (`observe.ts:1402`); the values are already computed (`observe-views.ts:4234-4241`, `livestock-husbandry.ts:1904-1926`).
- Project the ration switch penalty and bunk assessment into the ration readout; both resolve in `livestock-ration.ts` (`livestock-ration.ts:444`, `livestock-ration.ts:731`).
- Publish the processor slot ledger and capacity (booked, remaining, weight bounds, late window) to `TurnContext` so the queue card is engine truth, not a client guess (`livestock-processing.ts:51-163`, `livestock-processing.ts:807`).
- Surface `processorPickupRisk` and `processorPickupDue` (already in `get_herd_status`, `foundation.ts:348-367`, `foundation.ts:697-706`) on the pen or processor card.
- Carry the carcass-grade estimate and the late-sale discount to the sale gate, labelled as estimates until the processor ticket (`livestock-processing.ts:296`, `livestock-processing.ts:439-446`).
- Surface the disposal compounding charge per herd instead of the nominal Market slice (`market-desk.tsx:1339-1343`).

## Accessibility

- Keyboard: pen board -> Herd page -> tablist (Arrow/Home/End at `animals-desk.tsx:1964-1970`) -> action -> confirm; focus is trapped in the dialog (`action-dialog.tsx:76`) and Escape backs out (`action-dialog.tsx:264`).
- Ration, disease, withdrawal and quarantine are icon + text; tone is never the only carrier.
- Numbers carry kg, L, cm, ppm, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:252-261`).
- At 360 px the ration table must stack to one row per component. `LineTable` is a two-column table (`animals-desk.tsx:364-405`); not verified this pass.
- Action buttons are `size="sm"` at 28 px (`button.tsx:25`); the quantity steppers need at least 44 px.
- Reduced motion is global (`global.css:216-236`, `global.css:263-274`); condition and thermal bands settle instantly and no disease event flashes.

## Player mental model and learnability

- **Prerequisites:** cattle need a balanced ration, clean water, space and dry footing; cattle get respiratory disease; a sale has a grade and a gate.
- **Likely misconception:** "more feed means more gain." The ration card must show components against the phase need, because an unbalanced ration or an abrupt switch loses gain even when the bunk is full (`livestock-ration.ts:195`, `livestock-ration.ts:444`).
- **First success:** mixing a correct ration and watching the pen hold condition through a week.
- **Teaching order:** ration and water -> pen density and cleaning -> heat and cold -> health programme -> respiratory treatment and withdrawal -> processor slot and grade -> disposal -> year boundary.
- **Safe practice:** practice mode; ration changes previewed with their penalty; delivery previewed before confirm (`action-dialog.tsx:470-489`).

## Usability risks

- **A withdrawal block is mistaken for a bug** - prevention: the gate now renders the withdrawal as a countdown `Clock` (`sale-gate-banner.tsx:17-21`, `sale-gate-banner.tsx:72-96`), but the block still carries no remedy action (`herd-plan.ts:881-891`); recovery: link straight to the health board countdown.
- **The pen is read as healthy because no animal has died** - prevention: the pen card shows intake, condition and disease severity on a trend (`game-ui.tsx:138-207`); recovery: the health board history shows the slope.
- **Trust risk: "Ready for market: yes" is read as a good price.** It is a single engine boolean (`animals-desk.tsx:1347-1353`) with no grade, weight band or deduction estimate; the processor can still condemn or discount. Prevention: label it a readiness flag and show the estimate with its factors. Recovery: the settlement ticket after delivery (`action-dialog.tsx:1136-1160`).
- **A double-booked processor slot silently overwrites** - prevention: the slot card shows the existing booking and the coded refusal (`livestock-processing.ts:966-1023`); recovery: choose another slot; the refusal stays in the journal.
- **Disposal fees surprise** - prevention: the carcass card shows tonight's charge and the next compounding step (`livestock-husbandry.ts:1588-1622`); recovery: disposal options with costs. The ledger is now night-keyed so a re-run cannot double-charge (`livestock-husbandry.ts:1677-1745`), but the charge is still not on the pen page.
- **Disabled-action risk: the Feed button simply disappears.** `RationCard` renders it only when the action is available (`animals-desk.tsx:579-597`); a blocked feed (water outage, no ration lot) gives no reason and no link to the blocker (`registry-livestock.ts:521-531`). Prevention: render it disabled with the reason and a jump to water or inventory. Recovery: the herd page's reserve meters show the empty reserve (`animals-desk.tsx:527-564`).
- **The head field has no visible cap** - sell/thin forms accept any head above 1 (`action-fields.ts:846-856`), while the engine refuses head above the herd count (`registry-livestock.ts:2802-2807`). Prevention: bound the field to the pen's head and disable past it with the reason; recovery: keep the last valid value visible after a refusal.

## Emotional experience and pacing

- **Before:** responsibility for a pen of animals that cannot tell you what is wrong.
- **During:** tension in a heat wave or a respiratory outbreak; quiet satisfaction in a good bunk.
- **After:** relief at a clean load, or sober acceptance when a condemn is the honest result.
- **Peak and ending:** the processor ticket is the peak - grade, weight and deductions landing together - and the ending is the empty pen with its history kept. Remove shame without removing weight: the UI teaches, it never scolds.

## Juice and feedback moments

- **Ration balanced** (level 1): the component rows settle into the phase band; reduced motion: static rows; sound: none.
- **Sick steer pulled** (level 2): the case marker moves to the sick pen and the severity chip updates; reduced motion: static list update; sound: one low note, opt-in.
- **Heat mitigated** (level 2): the thermal band eases after shade and water; reduced motion: final band; sound: none.
- **Load settles** (level 3): grade and deduction lines land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.

## Open questions

- Should the player see individual steers or only the pen aggregate at herd detail?
- How much of the respiratory chain should be discoverable only through a vet call?
- Should processor capacity bite every day or only in peak season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - the ration notice and species/pen alerts still use engine phrasing (`animals-desk.tsx:647-659`, `species-husbandry.ts:734-766`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the shared dialog does (`action-dialog.tsx:470-489`); the ration mix and slot booking do not exist to preview.
- [ ] The result is visible in the journal/inbox and can be inspected - the receipt is (`action-dialog.tsx:1055-1133`); the journal shows only farm-wide deltas (`feedback.ts:77-115`).
- [ ] The pen card shows intake, condition and disease severity declining before mortality - one gauge value, no trend (`game-ui.tsx:138-207`).
- [ ] A short ration or abrupt phase switch shows the gain penalty and persists until corrected - only the post-hoc switch notice exists (`animals-desk.tsx:647-659`).
- [ ] One respiratory case is traced to pen-mates and to the shared bunk and water on the spread panel - no spread panel (`livestock-disease.ts:48-71`).
- [ ] A withdrawn steer is refused at the processor with a coded reason and a release path - the gate names withdrawal (`herd-plan.ts:881-891`) but the row has no remedy; certificate, traceability and buyer test are "Not checked" (`herd-plan.ts:892-913`).
- [ ] A double-booked processor slot refuses the second booking instead of overwriting it - no slot picker in the UI (`livestock-processing.ts:807`).
- [ ] Disposal charges are visible nightly and do not silently compound - no disposal card (`market-desk.tsx:1339-1343`), though the night key now prevents a double charge (`livestock-husbandry.ts:1677-1745`).
- [ ] Recovery is charged once and residual damage stays on the pen record - no pen record of residual damage in the UI.
- [ ] The ration dialog uses component inputs with the phase need beside each, bounded and defaulted to the current mix; no ration is entered as an id or JSON - the ration card is read-only (`animals-desk.tsx:567-666`).
- [ ] A delivery receipt shows head, price, commission, yardage and cash after, and a refusal receipt names the code and the release path - the shared receipt shows tool data (`action-dialog.tsx:1082-1094`); no processor delivery ticket exists.
- [ ] The processor slot picker disables an already-booked slot and shows its booking - no picker.
- [ ] The pen page at 360 px has no horizontal overflow and 44 px steppers - not verified this pass; buttons are 28 px (`button.tsx:25`).
- [ ] Axe reports no serious/critical violations with the ration, health and processor dialogs open - no ration or processor dialog exists; not verified this pass.

## Core dependencies (out of scope)

- The ration, gain, disease and mortality models are engine calibration; the UI displays them.
- Carcass grading, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
