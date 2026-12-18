# Beef cow-calf - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/01-beef-cow-calf.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the strongest existing surface is still the herd page's Home tab: a condition gauge, feed and water reserve meters that label Estimate versus Reported (`animals-desk.tsx:527-565`), housing and production sections, and an ordered sale gate at the top. The shared action dialog ends every care action on a receipt with "Do another" (`action-dialog.tsx:1043-1134`), and the current dashboard now includes a Guided care router (`animal-care-wizard.tsx:12-49`) plus a days-left badge on the calving timeline (`animals-desk.tsx:695-727`). The biggest missing piece is still the calving chain: dystocia risk, the assist decision with its method ladder, and the colostrum window exist in the engine and in `get_herd_status` output, but the beef herd page shows only a due day.

## Since the last report

- **Fixed** - the receipt gap stays fixed: the receipt stage renders "Do another" (`action-dialog.tsx:1127-1131`), and it returns to the detail step with the herd choice kept (`action-dialog.tsx:498-502`).
- **Remains** - the care-due warning still speaks engine, has no consequence line, and is still board-only. The enabling token is now the tool name `husbandry_task` (`animals-desk.tsx:2273-2277`; source `observe-views.ts:4569`, `observe-views.ts:4815`), due reasons are joined raw (`animals-desk.tsx:2247-2251`), the card renders only in the board row (`animals-desk.tsx:3082-3085`), and the herd page never receives the readiness slice (props `animals-desk.tsx:1888-1918`, call `animals-desk.tsx:3346-3362`).
- **Partly fixed** - calving visibility improved but the chain is still absent. `ReproTimeline` now shows a "N day(s) left" badge (`animals-desk.tsx:695-727` via `herd-plan.ts:367-401`), and the Guided care router reaches "Assist a birth" (`animal-care-wizard.tsx:32-49`; `animals-desk.tsx:3234-3247`). But there is no dystocia band, assist window or colostrum countdown: the risk draw stays in `dystociaAtCalving` (`livestock-husbandry.ts:624-667`) and the window in `colostrumStatus` (`livestock-nutrition.ts:382-404`), neither of which is on `HerdObservation` (`observe.ts:1402-1628`); the beef header also hides `newbornHead` and `daysSinceBirth` that the observation does publish (`observe.ts:1415`, `observe.ts:1432`; only swine reads them, `herd-plan.ts:1908-1914`).
- **Remains** - the assist form still has no method choice. `method` and `operatorId` are declared (`action-catalog.ts:470-480`) but `manage_livestock` carries no metadata for `method` (`action-fields.ts:846-856`), and the fallback key table for `manage_livestock` has no `method` either, so the field never renders and jack is the only reachable method despite the 30/120/350 dollar ladder (`livestock-ration.ts:1342-1346`; engine `registry-livestock-husbandry.ts:801-830`).
- **Remains** - colostrum inputs are still unbounded, and now narrower: `calves` and `litres` are declared (`action-catalog.ts:459-469`) but have no schema or hint (`action-fields.ts:846-856`), so the dialog drops them and the engine defaults `calves=1`, `litresPerCalf=2` (`registry-livestock-followups.ts:949-955`).
- **Remains** - spread, disposal economics and condition history are still unsurfaced. The Health tab shows flat alert text (`animals-desk.tsx:1831-1851`, `animals-desk.tsx:2076-2087`); the Market disposal slice shows deadline fields but never the charge (`market-desk.tsx:1339-1343`; engine slice `observe-views.ts:1589-1620`); `disposalCompoundingPreview` (`livestock-husbandry.ts:1588-1622`) is published only by `get_herd_status` (`foundation.ts:432`, `foundation.ts:476`), and the condition gauge is still one value (`game-ui.tsx:138-207`) labelled Condition while plotting health or welfare (`herd-plan.ts:616-652`).
- **Remains** - the sale-gate remedy button still resolves by tool name only (`sale-gate-banner.tsx:59-65`), so a standstill or quarantine row can offer the first available `manage_livestock` verb - "Feed a herd" is first in the catalog (`action-catalog.ts:391-400`) - and the withdrawal row still carries no remedy at all (`herd-plan.ts:881-891`).
- **Remains** - the Sell tab still has no sale verb (`animals-desk.tsx:2116-2129`) while sale-class verbs exist (`action-catalog.ts:512-522`, `action-catalog.ts:1199-1224`), a blocked herd still has its sale chips removed rather than disabled with a reason (`animals-desk.tsx:2190-2196`), and - newly found - the board's three chips are alphabetical so feed and water are crowded out (`animals-desk.tsx:324-331`).
- **Remains** - touch targets, type sizes and units: every action is `size="sm"` at 28 px (`button.tsx:25`), tab buttons are `px-2 py-1 text-xs` (`animals-desk.tsx:2025`), and the care row is 10 px (`animals-desk.tsx:2246`) against the 12 px play minimum (`UX_LENS.md:145`); the care row also prints `Withdrawal 12t` in ticks (`animals-desk.tsx:2254-2256`) while the health list converts ticks to days (`herd-plan.ts:1705-1727`), and the care wizard prints a unitless `Withdrawal` line (`season-plan.ts:272-278`).
- **Remains** - hierarchy is still inverted and feedback is still farm-wide: welfare band, care chips and sale block live on the board row (`animals-desk.tsx:3052-3070`, `animals-desk.tsx:3082-3085`, `animals-desk.tsx:3107-3114`), while the herd page that owns the tabs and dialogs shows none of them, and the journal reports only cash, inbox, alerts, deadlines, day and phase (`feedback.ts:5-22`, `feedback.ts:77-115`; consumed at `GameScreen.tsx:950` and `day-recap-dialog.tsx:268`) - never a herd condition drop or a new mastitis case.
- **Remains** - year-boundary carry-over is still invisible per herd: `herdHistory` lists current linked records only (`animals-desk.tsx:1859-1886`; History tab `animals-desk.tsx:2130-2136`), the carry-over desk covers work orders only (`carryover-plan.ts:168-174`; engine `observe.ts:3749-3784`), and the Season recap shows a herd value estimate (`season-recap.ts:202-213`), not health, withdrawal, quarantine or calving records.
- **Newly found** - withdrawal tick ordinals can be read as day clocks. `withdrawalClocks` treats every numeric field under a withdrawal path as a clock (`herd-plan.ts:409-457`), and `withdrawalClocks` on the observation includes `startedTick` and `withdrawalUntilTick` (`observe-views.ts:3935-3968`); `withdrawalSaleBlock` then takes the largest as `daysRemaining` (`herd-plan.ts:752-779`), so the gate can print a tick ordinal as "day(s) remaining". This is a static reading, not runtime-verified.
- **Newly found** - Guided care is a router, not a care card: it lists all available animal verbs including read-only checks and sales (`animal-care-wizard.tsx:32-34`), previews herd stats but no cost (`animal-care-wizard.tsx:68-92`), and its herd picker leads with the raw id in monospace (`animal-care-wizard.tsx:113`).
- **Newly found** - opening the herd page renders it below the herd board, pasture card, species chores and ponds (`animals-desk.tsx:3257-3344`, `animals-desk.tsx:3346-3362`) with no scroll or focus move, so at 360 px the page the player just opened is several screens away.
- **Newly found** - raw engine tokens still leak elsewhere: `Next step: {enablingTool}` in the herd-work card (`animals-desk.tsx:170`), eggs (`animals-desk.tsx:989`), flock (`animals-desk.tsx:1015`), parlour (`animals-desk.tsx:1223`) and species chores (`animals-desk.tsx:1734`), plus the raw sale-gate code on the copper panel (`animals-desk.tsx:935-936`).
- **Newly found** - deadstock disposal has no guided verb: `husbandry_task` supports `dispose` with render/compost costs (`animal-care.ts:364-371`, `animal-care.ts:677-752`), but the catalog fixes only vaccinate, deworm, shear and bedding (`action-catalog.ts:595-634`), and the `dispose` verb in the catalog is the waste-container duty on `collect_waste` (`action-catalog.ts:826-832`; `operations.ts:226-275`).
- **Newly found** - a `forecastOnly` calving due date is shown as a settled countdown: the observation publishes the flag (`observe-views.ts:4147-4149`) and `reproTimeline` ignores it (`herd-plan.ts:387-395`). The top "Needs care" count can also disagree with the care cards, because it counts the `herdsOf` heuristic (`animals-desk.tsx:3187`) while the cards come from `readiness.herdCare` (`animals-desk.tsx:3188-3190`; `observe-views.ts:4762-4818`).

## What the prompt asks for

- See the baseline: head, value, health, condition, weight, stage, feed and water reserves, bedding age, pasture rest, programme coverage, withdrawal and quarantine.
- Name the trigger: skipped feed or water, overgrazing, stale bedding or shelter, a skipped vet or pregnancy check, a late calving assist, a new animal mixed in.
- Feel the first effect visibly: reserve share, hunger or thirst tier, condition, health, care stamp, dystocia or disease severity.
- Watch damage compound: condition drift, weight loss, mastitis, lameness, parasites, missed colostrum, gestation loss and disposal charges under clear bounds.
- See spread from one sick cow to her calf, pen-mates, the shared water or mineral point, bedding, the crew and the neighbouring herd.
- Find records after the year boundary: health, condition, withdrawal, quarantine, disease severity, disposal clock, calving records and cull history.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: feed, water, rest, bedding, vet, assisted calving, colostrum, treatment with withdrawal and disposal - charged once and bounded, residual damage kept.
- Face the buyer: a sick, thin or withdrawn cow is refused or discounted at every outlet, with no relabel, donation or auction bypass.
- Reconcile exactly once: head removed, lot provenance, cash, receivables, vet liability, disposal fine and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing reads it. AI cockpit counts what the agent's tool output publishes, since there is no separate AI herd view.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd baseline: head, health, condition, weight, stage, withdrawal | partial | partial | partial | `SpeciesHeader` `animals-desk.tsx:779-803`; beef header facts `herd-plan.ts:1930-1946`; `herdSections` `herd-plan.ts:229-336`; typed detail omits water/lactation/tank `observe-views.ts:4042-4079`; tool output `foundation.ts:141` |
| Feed and water reserve days | yes | partial | partial | `ReserveMeters` `animals-desk.tsx:527-565`; Estimate/Reported labels `animals-desk.tsx:550-558`; `herdReserveMeters` `herd-plan.ts:499-548`; engine days `observe.ts:1475-1481` |
| Bedding age, shelter, pasture rest | partial | partial | partial | Bedding chip `animals-desk.tsx:2263-2266`; `beddingAgeDays` `livestock-husbandry.ts:783`; `RotationBoard` `animals-desk.tsx:2349-2495`; `GrazingPanel` `animals-desk.tsx:1763-1820`; care in `get_herd_status` `foundation.ts:488` |
| Care-due card with cause, lateness, enabling action | partial | no | partial | `CareDueCard` `animals-desk.tsx:2243-2285`; engine rows `observe.ts:1927-1946`; due day `observe.ts:3794-3845`; readiness in the agent prompt `prompt.ts:350` |
| Calving card: dystocia band, assist window, colostrum | partial | partial | partial | Due + days left `animals-desk.tsx:695-727`; verbs `action-catalog.ts:459-480`; `dystociaAtCalving` `livestock-husbandry.ts:624-667`; `colostrumStatus` `livestock-nutrition.ts:382-404`; tool output `foundation.ts:409-414`, `foundation.ts:468`, `foundation.ts:513` |
| Disease severity, quarantine and spread | partial | partial | partial | Disease chip `animals-desk.tsx:2257-2262`; `AlertBlock` `animals-desk.tsx:1831-1851`; contact factor `livestock-disease.ts:48-64`; neighbour pressure `livestock-disease.ts:408-439`; neighbour multiplier in the tool `foundation.ts:422-431`, `foundation.ts:475` |
| Treatment, withdrawal and sale gate | partial | partial | partial | `TreatmentClockList` `animals-desk.tsx:963-976`; `withdrawalClocks` `herd-plan.ts:409-457`; `saleGate` `herd-plan.ts:855-918`; `SaleGateBanner` `sale-gate-banner.tsx:48-141` |
| Buyer refusal and release path | partial | partial | partial | Gate rows `herd-plan.ts:855-918`; remedy matching `sale-gate-banner.tsx:59-65`; fallback text `sale-gate-banner.tsx:116-118`; engine enabling tool `livestock-sale-gate.ts:124-137` |
| Disposal and cull economics | no | partial | partial | `disposalClock` `livestock-husbandry.ts:1446-1506`; `staleDisposalClock` `livestock-husbandry.ts:1548-1580`; `disposalCompoundingPreview` `livestock-husbandry.ts:1588-1622`; nominal Market slice `market-desk.tsx:1339-1343`; tool preview `foundation.ts:432`, `foundation.ts:476`; no dispose verb `action-catalog.ts:595-634` |
| Condition or health trend | no | no | partial | `MetricGauge` draws one value and one bar `game-ui.tsx:138-207`; `bcsTrend` in the tool `foundation.ts:491`; no trend field on `HerdObservation` `observe.ts:1402-1628` |
| Year-boundary carry-over visible in the UI | no | no | no | `herdHistory` lists current linked records only `animals-desk.tsx:1859-1886`; History tab `animals-desk.tsx:2130-2136`; work-order carry-over only `carryover-plan.ts:168-174`; Season recap herd value `season-recap.ts:202-213` |
| Welfare band and premium | partial | partial | partial | `welfareReadout` `herd-plan.ts:1664-1691`; band badge on the board row `animals-desk.tsx:3052-3070`; separate welfare tool `animal-care.ts:878`; not on the herd page |
| Mineral safety and copper withdrawal | partial | partial | partial | `MineralsPanel` `animals-desk.tsx:805-961`; copper clock and sale gate `animals-desk.tsx:910-947`; minerals in the tool `foundation.ts:469` |
| Receipt and one-time reconciliation | partial | partial | no | Preview/receipt stages `action-dialog.tsx:470-560`, `action-dialog.tsx:1043-1134`; settlement ticket `action-dialog.tsx:1150-1159`; receipt rows are settlement-key filtered `settlement-preview.ts:37-50` |

## Gaps

- The calving chain is data-complete in the engine and absent in the UI. `get_herd_status` already returns `dystociaRisk` and `colostrum` (`foundation.ts:409-414`, `foundation.ts:468`, `foundation.ts:513`) with alerts for an open colostrum window and dam-side calving risk (`foundation.ts:527-550`), and plain-language copy exists (`language.ts:281-290`), yet `HerdObservation` carries neither (`observe.ts:1402-1628`) and the Breeding tab shows only the timeline and lifecycle (`animals-desk.tsx:2088-2095`).
- The assist form cannot express the decision that matters. `method` never renders (`action-catalog.ts:470-480`; `action-fields.ts:846-856`), so the player cannot buy the safe vet path or the section, and `operatorId` is free text with no worker picker (`entity-options.ts:164`, `entity-options.ts:184`). The fee and severity appear only in the dry-run preview, after the choice.
- Colostrum is duplicated and unparameterised: the curated "Feed colostrum" drops `calves`/`litres`, while the uncovered specialist `give_colostrum` (`action-catalog.ts:2694-2716`; `registry/foundation.ts:179-186`) renders the same keys as unbounded generic fields. With two newborns the default feeds one and silently misses the rest (`registry-livestock-followups.ts:949-955`, `registry-livestock-followups.ts:983-991`).
- The care-due card cannot teach or be acted on: it prints `husbandry_task` and raw due codes (`animals-desk.tsx:2247-2277`), names no consequence even though `careStatus` computes a daily health penalty (`care.ts:406-448`) that the observation drops (`observe-views.ts:4792-4816`), and lives only on the board row (`animals-desk.tsx:3082-3085`).
- Spread has no player surface: within-herd contact and neighbour pressure are engine factors (`livestock-disease.ts:48-64`, `livestock-disease.ts:408-439`), and the only disease UI is a chip and alert text (`animals-desk.tsx:2257-2262`, `animals-desk.tsx:1831-1851`).
- Disposal has no card and no verb: the Market slice never shows tonight's charge (`market-desk.tsx:1339-1343`), the compounding preview is tool-only (`livestock-husbandry.ts:1588-1622`; `foundation.ts:432`), and the dispose task is unreachable (`action-catalog.ts:595-634`).
- The condition gauge cannot teach the slope: it is one health or welfare reading (`herd-plan.ts:616-652`) drawn by a one-value `MetricGauge` (`game-ui.tsx:138-207`), with no history even though `conditionScoreHistory` exists engine-side (`foundation.ts:491`).
- The sale path is split: the Sell tab renders gate, minerals and quote but no verb (`animals-desk.tsx:2116-2129`), the board caps chips at three alphabetically (`animals-desk.tsx:324-331`, `animals-desk.tsx:2190-2196`), and a blocked herd loses its sale chip instead of showing it disabled (`animals-desk.tsx:2190-2196`).
- The withdrawal clock is untrustworthy in two places: tick ordinals are labelled as days in the gate (`herd-plan.ts:409-457`, `herd-plan.ts:752-779`) and the board reason repeats it (`animals-desk.tsx:3107-3114`).
- The journal reports no herd event: only farm-wide deltas (`feedback.ts:5-22`, `feedback.ts:77-115`), so a condition drop, a mastitis case or a missed colostrum window is not kept as a story line.
- Hierarchy is inverted: welfare, care and sale block are on the board row (`animals-desk.tsx:3052-3070`, `animals-desk.tsx:3082-3085`, `animals-desk.tsx:3107-3114`), not the herd page; and the herd page opens off-screen (`animals-desk.tsx:3346-3362`).
- The Guided care wizard does not know why the herd needs care: it lists every available animal verb (`animal-care-wizard.tsx:32-34`), shows no cost (`animal-care-wizard.tsx:68-92`) and leads with the raw herd id (`animal-care-wizard.tsx:113`).

## Proposed UX

- **Entry and hierarchy:** Animals desk -> Herd board -> the beef card -> Herd page. The board row is triage (welfare, one care badge, sale block); the herd page is the workbench and should lead with the care ribbon, condition trend, calving and disposal, not bury them.
- **Care ribbon, first on Home:** one row per due chore with how late it is, the plain consequence ("condition will fall tonight") and a real button for the resolved action, sourced from `herdCareRows` (`herd-plan.ts:100-138`) and ordered by the catalog's care order (`action-catalog.ts:391-480`), never alphabetically. Keep the board badge only as a summary.
- **Calving card, on Breeding:** due date with a "forecast" tag when `forecastOnly`, the dystocia risk band and its reasons, an Assist control with method (jack/vet/section), the fee from `ASSIST_FEES_CENTS` (`livestock-ration.ts:1342-1346`) and the expected calf-loss trade, plus a newborn row with colostrum reserve, calves fed, a colostrum countdown and bounded `calves`/`litres` defaulted to the gap. Reuse `ReproTimeline` (`animals-desk.tsx:695-727`) and the existing verbs (`action-catalog.ts:459-480`).
- **Condition trend:** a 14-day sparkline under the gauge, with the estimate band drawn as a band and the last point labelled as the settled value. Extract the Market desk's `CloseSparkline` (`market-desk.tsx:306-341`) instead of extending `MetricGauge`.
- **Spread panel, on Health:** exposed cohorts, water/mineral point, bedding and neighbouring herds, each with the path and the mitigating action (quarantine, treat, separate water), from the factors in `livestock-disease.ts:48-64` and `livestock-disease.ts:408-439`.
- **Disposal card, on Home or Health:** uncollected head, tonight's charge, next compounding step and the render/compost options with cost, from `disposalCompoundingPreview` (`livestock-husbandry.ts:1588-1622`); add a dispose verb to the husbandry actions (`action-catalog.ts:595-634`).
- **Sale gate:** resolve the remedy by the full action intent (tool + action) or a published action id (`sale-gate-banner.tsx:59-65`; `livestock-sale-gate.ts:124-137`); add a withdrawal release row with product and release day (`herd-plan.ts:881-891`); keep the sale action visible but disabled with the countdown.
- **Withdrawal clocks:** render day-based clocks only, named by product, from `treatmentClocks` (`herd-plan.ts:1705-1727`), not the generic path walker (`herd-plan.ts:409-457`).
- **Guided care:** show the due reasons and the engine cost preview in the wizard, separate care verbs from sale/read verbs (`animal-care-wizard.tsx:32-34`), and label herds with species and head before the id (`animal-care-wizard.tsx:113`).
- **Herd page placement:** render it above the board or scroll and focus the page when "Herd page" is pressed (`animals-desk.tsx:3118-3126`, `animals-desk.tsx:3346-3362`).
- **Receipt:** keep "Do another" and add a herd summary line - what was given, cost, reserve or condition after, withdrawal started - rather than relying on settlement-key filtering (`settlement-preview.ts:37-50`).

## Data and server needs

- Project `readiness.herdCare` with a plain-language consequence, `healthPenaltyPerDay` and a resolved action id per due reason; `careStatus` already computes the penalty (`care.ts:406-448`) and the row drops it (`observe-views.ts:4792-4816`). Either publish `alternatives`/`blockedCapabilities` or delete the dead fields (`herd-plan.ts:92-93`; `observe.ts:1943-1945`).
- Add `colostrum` and `dystociaRisk` to `HerdObservation`; both are already computed for `get_herd_status` (`foundation.ts:409-414`, `foundation.ts:468`; `colostrumStatus` `livestock-nutrition.ts:382-404`; `damSideDystociaRisk` `care.ts:792`).
- Publish a bounded `conditionScoreHistory`/`bcsTrend` per herd; `get_herd_status` already reads it (`foundation.ts:491`) while `HerdObservation` has no such field (`observe.ts:1402-1628`).
- Expose the disposal projection on the herd or animals slice (`wouldBeChargeCents`, `daysLate`, `entericPressure`) instead of only in the tool (`foundation.ts:432`, `foundation.ts:476`) and the nominal Market row (`observe-views.ts:1589-1620`).
- Publish the engine sale-gate code and enabling action per herd (`livestock-sale-gate.ts:124-137`, `livestock-sale-gate.ts:471-755`); today the UI reconstructs the gate from standstill, withdrawal and records (`herd-plan.ts:855-918`).
- Publish withdrawal as a day-based summary with product and treatment id, and stop surfacing raw `startedTick`/`withdrawalUntilTick` in `withdrawalClocks` (`observe-views.ts:3935-3968`), which the generic walker mislabels (`herd-plan.ts:409-457`).

## Accessibility

- Keyboard: herd board -> Herd page -> tablist (Arrow/Home/End handled at `animals-desk.tsx:1961-1979`) -> action -> confirm; the action dialog traps focus (`action-dialog.tsx:166`) and Escape backs out (`action-dialog.tsx:264-271`). Opening the herd page does not move focus or scroll to it (`animals-desk.tsx:3346-3362`).
- Touch targets: every action is `size="sm"` at 28 px (`button.tsx:25`) and tabs are `px-2 py-1 text-xs` (`animals-desk.tsx:2025`) - below the 44 px the prompt requires.
- Type: the care row is 10 px (`animals-desk.tsx:2246`), the wizard chips are 10 px (`chore-wizard.tsx:52`), and many labels are 11 px, under the 12 px play minimum (`UX_LENS.md:145`).
- Icon + text is respected: tone is never the only carrier, and gauges expose a numeric `aria-valuetext` (`game-ui.tsx:190-198`).
- Reduced motion is global (`global.css:216-236`, `global.css:263-277`), so cards and the receipt settle instantly; no flashing exists on disease events.
- Units are mixed: `°C`, `kg`, `L` and `day(s)` are labelled, but the care row prints ticks (`animals-desk.tsx:2254-2256`) while the health list converts to days (`herd-plan.ts:1717`), and the care wizard prints a unitless withdrawal number (`season-plan.ts:272-278`).
- The 360 px reflow, 44 px audit and axe scan are not verified this pass; the tablist wraps (`animals-desk.tsx:2007`), but the `LineTable` is a plain `w-full` table (`animals-desk.tsx:372`) and may overflow with long values.

## Player mental model and learnability

- **Prerequisites:** animals need food, water, shelter and care at calving; sick animals spread disease; a sale has gates.
- **Likely misconception:** "the herd is fine until it is dead." The condition gauge and reserve meters must show the slope before mortality, or the player only ever sees the cliff - which is why the missing condition history matters.
- **First success:** getting the pair through one calving and one clean week. The days-left badge now hints at the due date, but without a calving card the peak decision is still blind.
- **Teaching order:** feed and water -> bedding -> calving and colostrum -> disease -> treatment and withdrawal -> spread -> sale refusal -> disposal -> year boundary. The Guided care wizard currently teaches the tool list, not this order.
- **Safe practice:** practice mode, reversible care actions, and a sale previewed before confirm; the shared preview stage supports this (`action-dialog.tsx:470-560`).

## Usability risks

- **A withdrawn cow is sold by accident** - prevention: keep the Sell action visible but disabled with product, days and release date; today the sale chip is removed entirely when blocked (`animals-desk.tsx:2190-2196`) and the Sell tab has no verb (`animals-desk.tsx:2116-2129`). Recovery: the gate banner (`herd-plan.ts:855-918`).
- **Trust risk: "Condition" is not body condition** - prevention: name the source in the label ("Health 82%") and draw BCS separately (`herd-plan.ts:616-652`; `animals-desk.tsx:668-693`); recovery: the detail line already names the source.
- **Trust risk: a tick ordinal read as a day countdown** - prevention: render only day-based clocks and name the product (`herd-plan.ts:409-457`, `herd-plan.ts:752-779`); recovery: the engine's `daysRemaining` in `withdrawalClocks` (`observe-views.ts:3935-3968`).
- **Spread is invisible until the herd is sick** - prevention: the spread panel names the path and the exposed ids on the first case (`livestock-disease.ts:48-64`, `livestock-disease.ts:408-439`); recovery: quarantine and treat from the same card.
- **A recovered cow is assumed fully restored** - prevention: residual damage stays on the record and the value reflects it; recovery: the History tab shows the chain (`animals-desk.tsx:1859-1886`), though it only lists what is currently linked.
- **Disposal fees surprise the player** - prevention: the carcass card shows tonight's charge and the next step (`livestock-husbandry.ts:1588-1622`); recovery: the render/compost options with costs (`animal-care.ts:677-752`), which need a verb first.
- **The calving decision has no visible deadline** - prevention: a calving card with the assist window and the cost of waiting; the dialog already supports Escape and focus return (`action-dialog.tsx:264-271`), so the card can reuse it.
- **The care warning is noise** - prevention: one plain sentence and one button per due chore; recovery: the journal line after the action.

## Emotional experience and pacing

- **Before:** responsibility with a little dread - the pair depends on you through the winter.
- **During:** tension during a calving or a disease; quiet satisfaction in routine care, which the Guided care wizard makes a little smoother.
- **After:** relief after a clean calving, or sober acceptance when a cull is the honest choice.
- **Peak and ending:** the calving outcome is the peak; the year-boundary record is the ending. Remove shame, keep weight: the UI teaches, it never scolds.

## Juice and feedback moments

- **Clean calving** (level 3): the calf card appears with its first stats and the colostrum countdown starts; reduced motion: static calf card; sound: one soft low call, opt-in.
- **Condition recovers** (level 2): the gauge rises to the settled value after care; reduced motion: final gauge; sound: none.
- **Disease spread warning** (level 2): a calm amber card with the path and the action; reduced motion: static card; sound: one low note, opt-in.
- **Cull sale settles** (level 3): quote, deductions and net land on one ticket - weighty, not cheerful; reduced motion: final ticket; sound: quiet, nothing celebratory. The receipt already has the rise animation and seal (`action-dialog.tsx:1065`, `action-dialog.tsx:1073`).

## Open questions

- How much of the disease chain should be visible versus discovered through a vet call?
- Should the player ever see individual animals, or only the herd aggregate?
- How forgiving should the year boundary be - full carry-over of disease and debt, or a bounded reset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - the care row and other cards still print engine tokens (`animals-desk.tsx:2273-2277`, `animals-desk.tsx:170`, `animals-desk.tsx:1734`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the shared dialog does (`action-dialog.tsx:470-560`), but the assist form cannot choose its method and there is no calving, disposal or herd-sale flow on the herd page.
- [ ] The result is visible in the journal/inbox and inspectable - the receipt is (`action-dialog.tsx:1043-1134`); the journal only shows farm-wide deltas (`feedback.ts:77-115`).
- [ ] The herd card shows condition and reserves declining before mortality - one gauge value, no trend (`game-ui.tsx:138-207`).
- [ ] A warning names the cause, severity, affected ids, deadline and enabling action - due reasons, disease severity and due day exist (`animals-desk.tsx:2247-2272`); the action is a raw tool name and no consequence is named.
- [ ] Recovery is reachable, charged once and leaves residual damage visible - no residual-damage readout exists on the herd.
- [ ] Every outlet consumes the same withdrawal, quarantine and condition gate - engine-side (`livestock-sale-gate.ts:471-755`); the UI gate mirrors only what the observation carries (`herd-plan.ts:855-918`).
- [ ] Disposal charges are visible and do not silently compound unseen - no disposal card and no dispose verb (`market-desk.tsx:1339-1343`; `action-catalog.ts:595-634`).
- [ ] Damage and records survive the year boundary - engine persists; the History tab shows current linked records only (`animals-desk.tsx:2130-2136`).
- [ ] Feed, water, vet and treatment dialogs end in a receipt with the posted cost, the state after and any withdrawal started; "Do another" keeps the herd selected - "Do another" exists (`action-dialog.tsx:1127-1131`) and the choice is kept (`action-dialog.tsx:498-502`); the receipt body is generic tool data.
- [ ] Every quantity is bounded and unit-labelled (kg feed, L water, 0-24 h assist window) and defaults to the reserve gap or the day's need - colostrum `calves`/`litres` and assist `method` have no metadata (`action-fields.ts:846-856`).
- [ ] Herd, animal and buyer fields are pickers with readable labels; no raw id is typed - `operatorId` is free text and `method`, `calves`, `litres` do not render (`action-catalog.ts:459-480`; `entity-options.ts:164`).
- [ ] The herd page at 360 px has no horizontal overflow and every action target is at least 44 px - not verified this pass; code uses 28 px `size="sm"` buttons (`button.tsx:25`) and small tabs (`animals-desk.tsx:2025`).
- [ ] Axe reports no serious/critical violations on the herd page with the vet and calving dialogs open - no vet or calving dialog exists; not verified this pass.

## Core dependencies (out of scope)

- The disease, growth, dystocia and colostrum models are engine calibration; the UI displays them.
- Carcass grading, cull prices and buyer gates are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
