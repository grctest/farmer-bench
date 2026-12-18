# Broilers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/05-broilers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the poultry herd page has a batch lifecycle timeline, species chores and a generic sale gate, but feed conversion, the mortality trend, the phase switch, brooder and litter readouts, the processor queue, the late-sale discount and disposal charges are still not surfaced. This pass also found that the batch-finish card is unreachable on a broiler house page, because the poultry tab set has no batch tab.

<!-- test-run-evidence:start -->
## Test run evidence

> Carried from the previous pass (2026-12-16) - **not re-run this pass**, per the no-tests constraint. Treat the outcomes below as prior evidence, not current truth.

> 2026-12-16 · `ux_playwright/specs/consequences/animals/05-broilers.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 248 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Density above the cap refuses placement and prices welfare | gap holds | gap: verification #1-#2 prove the 2,500-head broiler cap refuses assignment, but the dashboard shows only a farm-wide housing gauge, not per house against the cap, and the welfare cost of crowding is not priced at placement [assertion: Error: expect(locator).toBeVisible() failed] |
| A missed or abrupt phase switch shows the penalty and the feed-conversion loss | gap holds | gap: no phase card and no switch verb - phases are derived from age (verification #3 records the 21/42 boundary off-by-one) and the feed verb is the only pen action, so neither the penalty nor the FCR loss can be previewed; the FCR readout is absent entirely [assertion: Error: expect(locator).toBeVisible() failed] |
| Heat and water failure reduce intake and raise mortality visibly | gap holds | gap: heat exposure has no card on the poultry page (the grazing tab is not offered), and intake and mortality are not shown against it; M5 also leaves the batch birdCount unreconciled with herd head after mortality [assertion: Error: expect(locator).toBeVisible() failed] |
| A rejected load is refused at every outlet and the batch stays inspectable | gap holds | gap: no outlet list consumes the refusal, and the batch lifecycle shows no rejection or grade state to inspect; M6 leaves the hatchery cost off the herd value [assertion: Error: expect(locator).toBeVisible() failed] |
| Late delivery shows the discount before the confirm | gap holds | gap: the minimum market age and the late-sale window are enforced by the gate but never shown - no late-window badge and no discount in the delivery preview; L8 lets live, auction and cull outlets bypass the late-sale waste haircut [assertion: Error: expect(locator).toBeVisible() failed] |
| Disposal charges are visible and do not compound unseen | gap holds | gap: M5 leaves the mortality pickup unreconciled with the batch count and the chore shows no disposal charge or trend; compounding appears only as an engine slice in the Market desk [assertion: Error: expect(locator).toBeVisible() failed] |
| HPAI standstill and depopulation are shown with their limits and the history kept | gap holds | gap: standstill is only a chip and a gate row; there is no HPAI card with the control zone, the movement limits or the depopulation indemnity, and no history-kept statement [assertion: Error: expect(locator).toBeVisible() failed] |
| The phase switch is a labelled choice with each phase's age range and the abrupt-change… | gap holds | gap: no phase switch control exists at all - the phases are derived from age and the only pen action is feed [assertion: Error: expect(locator).toBeVisible() failed] |
| Mortality pickup and thinning are bounded counts; the processor slot picker disables a… | gap holds | gap: the chore form has no bounded mortality count and there is no processor slot picker, so a booked slot cannot be shown or disabled; verification #11-#12 prove the processor capacity is a finite per-day ledger that refuses over-capacity before head removal [assertion: Error: expect(locator).toBeVisible() failed] |
| The delivery receipt shows weight, grade, deductions and cash; a refusal keeps the code… | gap holds | gap: there is no delivery receipt with weight, grade, deductions and cash after, and the refusal keeps no release path; M6 means the hatchery cost never reaches the herd value the grade is priced from [assertion: Error: expect(locator).toBeVisible() failed] |
| The house page at 360 px has no horizontal overflow and 44 px action targets | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 247 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-05-br-c9db5-w-and-44-px-action-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-05-br-c9db5-w-and-44-px-action-targets-/error-context.md) |
| Axe reports no serious/critical violations with the phase and delivery dialogs open | gap holds | gap: the surface has serious axe violations (color-contrast) and there is no phase dialog, and no delivery dialog beyond the generic feed form [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The house page at 360 px has no horizontal overflow and 44 px action targets` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 247 | ]);.

### Notes

- Buying 6 beef head through the turn API is refused with `TOOL_FAILED` -> `VALIDATION_ERROR` -> `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`; reproduced on a fresh server with no browser.
- The 360 px test expects `HOUSING_CAP_EXCEEDED` but receives `TOOL_FAILED`; the same mismatch appears on the feedlot, layer, broiler, sheep, swine and guardian-dog specs, so the cap refusal is not reachable behind the invariant.
<!-- test-run-evidence:end -->

## Since the last report

- **Remains** - feed conversion, the prompt's teaching number, is modelled (`SpeciesGrowthCurve.feedConversionRatio` `livestock-growth.ts:30`; calibrated baselines `calibrated-livestock.ts:55-121`, helper `calibrated-livestock.ts:273-287`) but no dashboard file reads it (no `feedConversion`/`fcr` match under `src/_astro/src`).
- **Remains** - mortality has no trend. It is computed in the tick (`mortalityHeadLost` `livestock-tick.ts:1556-1557`, `mortalityRate` `livestock-tick.ts:1636-1637`) but the player sees only a global alert-count delta (`feedback.ts:77-115`), so a spike reads as noise.
- **Remains** - no phase card and no phase switch verb: phases are derived from age (`BROILER_PHASES` `livestock-ration.ts:103-133`) and `feed` is the only pen action (`action-catalog.ts:392-400`). `broilerPhaseReadout` is now published by `get_herd_status` (`foundation.ts:709-711`) but no client reads it.
- **Remains** - brooder temperature is never shown even though `assessBrooder` prices a cold or hot brooder (`livestock-ration.ts:650-686`); `speciesDetail` is not in `HerdObservation` (`observe.ts:1402`), so the brooder chore's reading cannot reach the desk.
- **Partly fixed** - the litter chore now exists as a species chore (`manage_litter` `species-husbandry.ts:184-190`, rendered by `SpeciesChores` `animals-desk.tsx:1685-1760`), but litter condition is still only a bedding chip (`animals-desk.tsx:2263-2266`) with no ammonia reading (`ammoniaPpmForHerd` `livestock-husbandry.ts:1904-1926`) and no nightly-debit explanation.
- **Remains** - the minimum market age and the late-sale window are enforced by the gate (`BROILER_MIN_MARKET_DAYS` `livestock-sale-gate.ts:112`, `BROILER_LATE_SALE_AFTER_DAYS` `livestock-sale-gate.ts:114`, logic `livestock-sale-gate.ts:713-753`) but the header shows no late-window badge and the delivery preview shows no discount.
- **Remains** - no processor queue: booked slots, remaining capacity and pickup windows are engine-side (`livestock-processing.ts:51-163`, `livestock-processing.ts:807`) and the delivery form is a bare `pickupDay` number (`action-fields.ts:910-920`).
- **Remains** - disposal compounding is only in the Market engine slice (`market-desk.tsx:1339-1343`); the mortality pickup chore does not show tonight's charge or the trend that caused it (`disposalClock` `livestock-husbandry.ts:1446-1506`, `disposalCompoundingPreview` `livestock-husbandry.ts:1588-1622`).
- **Partly fixed** - density: the housing gauges are now per housing with assigned/cap (`animals-desk.tsx:3197-3207`, rendered `animals-desk.tsx:3295-3309`) and the herd board shows a headroom badge (`animals-desk.tsx:2268-2270`), but there is still no per-house density against the broiler cap with the welfare cost of crowding priced at placement (`HERD_HOUSING_CAPS` `livestock-constants.ts:51`; `capacityHead` published `observe-views.ts:4060-4062`, `observe-views.ts:4122-4124`).
- **Newly found** - the poultry tab set is `home, feed, eggs, health, lifecycle, sell, history` (`herd-plan.ts:1049-1055`), so the `Batch` tab never exists for a broiler and `BatchPanel` (`animals-desk.tsx:1341-1386`) never renders on the broiler house page.
- **Newly found** - processor pickup risk and the next pickup date are computed for `get_herd_status` (`foundation.ts:348-367`, `foundation.ts:697-706`) but no client surface reads them.

## What the prompt asks for

- See the baseline: batch id, head, age, weight, phase, feed and water reserves, litter condition, brooder temperature, density against the cap, health and mortality state, withdrawal and quarantine.
- Name the trigger: an overcrowded pen, wet or ammonia-laden litter, a missed brooder check, a water failure, a skipped phase switch, heat exposure with no mitigation, or a sick bird.
- Feel the first effect: litter condition, reserve share, intake, health, disease severity and the care stamp change visibly.
- Watch it compound: nightly litter decay and health debit, heat-intake loss, the phase-switch penalty, poor feed conversion, mortality and a compounding disposal charge under clear bounds.
- See it spread: one sick bird reaches pen-mates through litter, brooder air, feed and water; the whole batch shares one processing load, so a contaminated batch can reject the load and delay other lots.
- Find it again after the year boundary: health, weight, phase, litter, mortality, disease, withdrawal, quarantine, the disposal clock and removal history.
- Act on the first warning: a house card naming cause, severity, batch ids, deadline and the enabling action before the batch is lost.
- Recover at a real cost: thin, restore water, correct the phase ration, manage litter, mitigate heat, treat with withdrawal, pick up mortalities, depopulate or dispose - charged once and bounded.
- Face the processor: an underweight, sick, late or withdrawn load is refused or discounted; a double-booked slot is a coded refusal, not a silent overwrite.
- Reconcile: head removal, meat-chicken lot provenance, processing fees, cash, receivables, disposal cost, indemnity and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| House header: head, age, weight, phase, mortality, withdrawal | partial | partial | no | `SpeciesHeader` `animals-desk.tsx:779-803`; poultry header facts `herd-plan.ts:1827-1853`; `herdSections` `herd-plan.ts:229-335` |
| Brooder and litter card | partial | partial | no | Bedding chip `animals-desk.tsx:2263-2266`; `LitterPanel` `animals-desk.tsx:1388-1430`; `assessBrooder` `livestock-ration.ts:650-686`; `ammoniaPpmForHerd` `livestock-husbandry.ts:1904-1926`; no brooder card |
| Phase card and switch penalty | partial | partial | no | Broiler phases `livestock-ration.ts:103-133`; ration switch clock `animals-desk.tsx:647-659`; no phase verb in `action-catalog.ts`; phase readout only in `foundation.ts:709-711` |
| Feed conversion | no | no | no | Calibrated FCR `calibrated-livestock.ts:55-121`, `livestock-growth.ts:30`; no readout in the desk |
| Mortality and health card | partial | partial | no | Mortality computed per tick `livestock-tick.ts:1556-1557`, `livestock-tick.ts:1636-1637`; only global alert delta in the journal `feedback.ts:77-115`; disease chip `animals-desk.tsx:2257-2261` |
| Processor queue, minimum and late market window | partial | partial | no | `BROILER_MIN_MARKET_DAYS` `livestock-sale-gate.ts:112`, `BROILER_LATE_SALE_AFTER_DAYS` `livestock-sale-gate.ts:114`, gate logic `livestock-sale-gate.ts:713-753`; capacity `livestock-processing.ts:51-163`; no queue card |
| Mortality pickup and disposal | partial | partial | no | `species-chore` verb `action-catalog.ts:1026-1035`; disposal compounding `livestock-husbandry.ts:1446-1506`, `livestock-husbandry.ts:1588-1622`; only an `EngineSlice` in Market `market-desk.tsx:1339-1343` |
| Sale gate and grade estimate | partial | partial | partial | `saleGate` `herd-plan.ts:855-918`; `SaleGateBanner` `sale-gate-banner.tsx:48-141`; `meatChickenGrade` `livestock-processing.ts:892` |
| Density against the cap | partial | partial | no | Per-housing gauge `animals-desk.tsx:3197-3207`, `animals-desk.tsx:3295-3309`; headroom badge `animals-desk.tsx:2268-2270`; `capacityHead` `observe-views.ts:4122-4124`; `HERD_HOUSING_CAPS` `livestock-constants.ts:51` |
| Heat and water failure | partial | no | no | THI and heat danger `observe-views.ts:4160-4172`; `GrazingPanel` `animals-desk.tsx:1763-1820`; `stockWaterOutage` `livestock-husbandry.ts:1866-1886`; frozen fraction `observe-views.ts:4178-4185` |
| Batch lifecycle | yes | partial | no | `LifecyclePanel` `animals-desk.tsx:1037-1077`; `poultryBatchTimeline` `herd-plan.ts:1746-1812`; `BROILER_GROWOUT_DAYS` `poultry.ts:32` |
| Year-boundary carry-over | no | no | no | History tab is current-session records only `animals-desk.tsx:2130-2136` |
| Receipt and reconciliation | partial | partial | no | `ToolReceipt` `action-dialog.tsx:1082-1094`; "Do another" `action-dialog.tsx:1128-1130` |

## Gaps

- Feed conversion - the prompt's teaching number - is modelled (`livestock-growth.ts:30`, `calibrated-livestock.ts:273-287`) but never shown. The poultry page lists eggs, laying head, lay multiplier, photoperiod, molt and production units (`animals-desk.tsx:978-1035`, `herd-plan.ts:1827-1853`).
- Mortality has no trend. It is computed in the tick (`livestock-tick.ts:1556-1557`, `livestock-tick.ts:1636-1637`) but the player sees only a global alert-count delta (`feedback.ts:77-115`), so a spike reads as noise.
- No phase card and no phase switch verb: phases are derived from age (`livestock-ration.ts:103-133`) and `feed` is the only pen action (`action-catalog.ts:392-400`), so the abrupt-switch penalty cannot be chosen or previewed. The only phase readout is in the `get_herd_status` tool (`foundation.ts:709-711`).
- Brooder temperature is never shown even though `assessBrooder` prices a cold or hot brooder (`livestock-ration.ts:650-686`); the brooder chore exists in the species-chore list but not its reading.
- Litter condition is a chip (`animals-desk.tsx:2263-2266`) and the Litter tab shows bedding dry/stale plus cold-wet risk (`animals-desk.tsx:1388-1430`), with no ammonia reading despite `ammoniaPpmForHerd` (`livestock-husbandry.ts:1904-1926`) and no nightly-debit explanation.
- The minimum market age and the late-sale window are enforced by the gate (`livestock-sale-gate.ts:713-753`) but the header shows no late-window badge and the delivery preview shows no discount.
- No processor queue: booked slots, remaining capacity and pickup windows are engine-side (`livestock-processing.ts:51-163`, `livestock-processing.ts:807`) and the delivery form is a bare `pickupDay` number (`action-fields.ts:910-920`).
- Disposal compounding is only in the Market engine dump (`market-desk.tsx:1339-1343`); the mortality pickup chore does not show tonight's charge or the trend that caused it.
- The batch-finish card is unreachable for broilers: the poultry tab set omits `batch` (`herd-plan.ts:1049-1055`), so `BatchPanel` (`animals-desk.tsx:1341-1386`) never renders there.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the broiler house card -> Herd page. The card shows head, age, a weight chip and one care badge (`animals-desk.tsx:3031-3145`).
- **House header:** head, age in days, average weight, phase chip, feed conversion with its target band, mortality today and to date, withdrawal chip.
- **Brooder and litter card:** brooder temperature against the 24-35 °C band with the `assessBrooder` verdict, litter condition, ammonia in ppm with its band, and the litter and brooder chore buttons (`species-husbandry.ts:176-240`).
- **Phase card:** current phase against age, the ration components, and the switch choice with the age each phase fits and the penalty priced beside it (`livestock-ration.ts:103-133`, `livestock-ration.ts:444`).
- **Mortality and health card:** deaths today, a small trend, disease severity, vaccination coverage, the compounding disposal charge and a pickup button bounded to today's deaths.
- **Water and heat card:** reserve days, frozen fraction, THI band and whether shade, shelter and water mitigation are active, with the mitigation action (`livestock-ration.ts:1076-1184`).
- **Processor queue:** booked slots, remaining capacity, the minimum market age, the late-sale window, the pickup risk, and the discount in dollars before delivery confirms (`livestock-sale-gate.ts:713-753`, `livestock-processing.ts:807`).
- **Sale gate:** weight and grade estimate labelled as an estimate, deductions, refusal code in words and the release action as a button (`herd-plan.ts:855-918`).
- **Receipt:** a phase switch, a mortality pickup and a delivery each end on a receipt with the weight and FCR delta, the cost and the grade; a refused load keeps the code and release action until dismissed (`action-dialog.tsx:1082-1133`).

## Data and server needs

- Publish feed conversion per batch and its delta in the herd observation; the calibrated FCR exists in `calibrated-livestock.ts:273-287`.
- Carry the mortality trend, not just today's rate, from `livestock-tick.ts:1556-1557` and `livestock-tick.ts:1636-1637` into the batch view.
- Add brooder temperature, ammonia, litter condition and pen-condition band to the flock observation (`assessBrooder` `livestock-ration.ts:650`, `ammoniaPpmForHerd` `livestock-husbandry.ts:1904`).
- Publish the processor slot ledger, minimum and late market days and the discount preview to `TurnContext` (`livestock-processing.ts:51-163`, `livestock-sale-gate.ts:112-114`).
- Surface `processorPickupRisk`/`processorPickupDue` from `get_herd_status` (`foundation.ts:348-367`, `foundation.ts:697-706`).
- Add the phase switch penalty preview from the ration seam (`livestock-ration.ts:438-472`).
- Keep the autonomy label; `farm-summary.tsx:303` renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: house board -> Herd page -> tablist (Arrow/Home/End, `animals-desk.tsx:1964-1970`) -> action -> confirm; focus is trapped in the dialog (`action-dialog.tsx:76`) and Escape backs out (`action-dialog.tsx:264`).
- Phase, disease, withdrawal and standstill are icon + text, never colour alone (e.g. the disease chip `animals-desk.tsx:2257-2261`).
- Numbers carry kg, g, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:252-261`).
- The mortality trend and phase table must stack at 360 px without horizontal scroll; the shared `LineTable` is currently two columns (`animals-desk.tsx:364-405`).
- Action and chore buttons are `size="sm"` at 28 px (`button.tsx:25`), below the 44 px target.
- Reduced motion is global (`global.css:216-236`, `global.css:263-274`); the growth gauge settles instantly and no mortality or heat event flashes.

## Player mental model and learnability

- **Prerequisites:** chicks need warmth, clean litter, water and the right feed phase; a batch is sold as a group.
- **Likely misconception:** "more feed makes more meat." Feed conversion must be visible, because a missed phase or a heat spike makes the number worse even when the bunk is full.
- **First success:** a batch that reaches market weight with a good grade.
- **Teaching order:** brooder -> water and feed -> phases -> litter -> heat -> mortality -> processing -> disposal.
- **Safe practice:** practice mode; a phase switch is previewed with its penalty; a delivery is previewed (`action-dialog.tsx:470-489`).

## Usability risks

- **A late batch looks the same as an on-time one** - prevention: the header shows the late window and the discount preview; recovery: deliver now or accept the discount.
- **Mortality is read as noise** - prevention: the mortality card shows the trend and the compounding disposal charge; recovery: pick up and dispose.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and the days remaining (`sale-gate-banner.tsx:17-21`); recovery: link to the health board.
- **Trust risk: the grade quote is an estimate until the processor settles** - prevention: label the estimate (`MetricGauge` supports an `estimate` tag, `game-ui.tsx:138-207`); recovery: the ticket shows the final grade.
- **The phase penalty is discovered after the switch** - prevention: the preview compares the current and new phase and prices the abrupt change; recovery: the receipt keeps the penalty and its date on the record.
- **A mortality spike is dismissed as noise** - prevention: the pickup card pins the trend and the compounding charge; recovery: dispose and watch the charge stop on the next receipt.

## Emotional experience and pacing

- **Before:** the buzz of a new batch.
- **During:** the heat of grow-out, and a mortality spike that demands a decision.
- **After:** pride at a clean load, or the sober accounting of a condemned one.
- **Peak and ending:** weigh day is the peak; the processor ticket is the ending. Remove grind, keep care.

## Juice and feedback moments

- **Chicks placed** (level 3): the brooder fills and the count settles; reduced motion: static count; sound: chirps, opt-in.
- **Weigh day** (level 2): the average weight ticks to the settled number; reduced motion: final number; sound: none.
- **Load settles** (level 3): grade, kilograms and deductions land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.
- **Mortality pickup** (level 1): the counter drops and the disposal cost posts; reduced motion: static counter; sound: none.

## Open questions

- Should the hatchery be required or optional for a first batch?
- How visible should ammonia be when the engine only publishes litter condition?
- Should the late-sale discount be soft or sharp for a first-time player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation - the shared dialog does (`action-dialog.tsx:470-489`); the phase switch does not exist.
- [ ] The result is visible in the journal/inbox and can be inspected - the receipt is (`action-dialog.tsx:1055-1133`); the journal shows only farm-wide deltas (`feedback.ts:77-115`).
- [ ] Density above the cap refuses placement and prices welfare - per-housing gauges exist (`animals-desk.tsx:3197-3207`), but the crowding welfare cost is not priced at placement.
- [ ] A missed or abrupt phase switch shows the penalty and the feed-conversion loss - no phase card, no switch verb.
- [ ] Heat and water failure reduce intake and raise mortality visibly - heat rows exist (`animals-desk.tsx:1763-1820`), but intake and mortality are not shown against them.
- [ ] A rejected load is refused at every outlet and the batch stays inspectable - no outlet list consumes the refusal.
- [ ] Late delivery shows the discount before the confirm - the window is enforced engine-side (`livestock-sale-gate.ts:713-753`) but never shown.
- [ ] Disposal charges are visible and do not compound unseen - only the Market slice (`market-desk.tsx:1339-1343`).
- [ ] HPAI standstill and depopulation are shown with their limits and the history kept - standstill is a chip and a gate row; no HPAI card.
- [ ] The phase switch is a labelled choice with each phase's age range and the abrupt-change penalty priced before confirm - no control exists.
- [ ] Mortality pickup and thinning are bounded counts; the processor slot picker disables a booked slot and shows its booking - the chore form has no count field (`action-catalog.ts:1026-1035`); no slot picker.
- [ ] The delivery receipt shows weight, grade, deductions and cash; a refusal keeps the code and the release path - the shared receipt shows tool data (`action-dialog.tsx:1082-1094`); no processor delivery ticket.
- [ ] The house page at 360 px has no horizontal overflow and 44 px action targets - carried from the previous pass as an unexpected failure; not re-run this pass; buttons are 28 px (`button.tsx:25`).
- [ ] Axe reports no serious/critical violations with the phase and delivery dialogs open - previous pass reported colour-contrast violations; no phase dialog exists; not re-run this pass.

## Core dependencies (out of scope)

- Growth curves, feed conversion, phase penalties and mortality are engine calibration; the UI displays them.
- Grade, minimum and late market days, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
