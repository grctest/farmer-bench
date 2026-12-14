# Broilers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/05-broilers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a broiler batch has a generic herd page, reserve meters, average weight, withdrawal clocks and guided poultry lifecycle verbs, but feed conversion, mortality, brooder and litter, phase rations, processor slots and the maturity gate are all invisible.

## What the prompt asks for

- See the baseline: batch id, head, age, weight, phase, feed and water reserves, litter condition, brooder temperature, density against the cap, health and mortality state, withdrawal and quarantine.
- Name the trigger: an overcrowded pen, wet or ammonia-laden litter, a missed brooder check, a water failure, a skipped phase switch, heat exposure with no mitigation, or a sick bird.
- Feel the first effect: litter condition, reserve share, intake, health, disease severity and the care stamp change visibly.
- Watch it compound: nightly litter decay and health debit, heat-intake loss, the phase-switch penalty, poor feed conversion, mortality and a compounding disposal charge under clear bounds.
- See spread: one sick bird reaches pen-mates through litter, brooder air, feed and water; the whole batch shares one processing load, so a contaminated batch can reject the load and delay other lots.
- Find records after the year boundary: health, weight, phase, litter, mortality, disease, withdrawal, quarantine, the disposal clock and removal history.
- Act on the first warning: cause, severity, batch ids, deadline and the enabling action before the batch is lost.
- Recover at a real cost: thin, restore water, correct the phase ration, manage litter, mitigate heat, treat with withdrawal, pick up mortalities, depopulate or dispose - charged once and bounded, residual damage kept.
- Face the processor: an underweight, sick, late or withdrawn load is refused or discounted, and a double-booked slot is a coded refusal, not a silent overwrite.
- Reconcile exactly once: head removal, meat-chicken lot provenance, processing fees, cash, receivables, disposal cost, indemnity and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| House header: head, age, weight, phase, FCR, mortality, withdrawal | partial | partial | no | `HerdPage` `animals-desk.tsx:552-756`; `productionCard` shows avg weight `herd-plan.ts:332-341`; batch age/phase is published `observe-views.ts:3405-3443` and unrendered; FCR and mortality are not in `HerdObservation` `observe.ts:1254-1356` |
| Feed and water reserves | yes | partial | no | `herdReserveMeters` `herd-plan.ts:371-420`; `ReserveMeters` `animals-desk.tsx:315-353` |
| Brooder and litter card | no | partial | no | `brooderTempC` is on herd state `herd-state.ts:314` and not observed; litter is not observed; no guided brooder or litter action in `action-catalog.ts` |
| Phase card: phase against age, ration, switch penalty | no | partial | no | Phase lives only in the unrendered `poultryBatches` `observe-views.ts:3405-3443`; `rationSummary` reads linked records only `herd-plan.ts:557-562`; feed is one generic action `action-catalog.ts:214-223` |
| Mortality and health card | no | partial | no | Mortality is absent from the observation; the only death trace is the deadstock deadline `observe.ts:2005-2012`, dumped in the Market desk `market-desk.tsx:726`; disease severity sits unread in `HerdCareObservation.disease` `observe.ts:1634-1638` |
| Density against the cap | partial | partial | no | Housing occupancy gauge `animals-desk.tsx:999-1034`; capacity `observe-views.ts:3510-3520`; no welfare pricing on placement |
| Processor queue: slots, capacity, late window | no | partial | no | Capacity gate and slot ledger in `livestock-processing.ts:110-171`; `processing-desk.tsx` has no livestock rows |
| Sale gate: maturity, late discount, withdrawal | partial | partial | no | `saleBlock` reads withdrawal only `herd-plan.ts:625-652`; the engine publishes `IMMATURE_BATCH` with days and kg remaining and a late-sale flag `livestock-sale-gate.ts:707-742`; no UI shows either |
| HPAI standstill and depopulation | partial | partial | no | `standstill` is observed `observe.ts:1345-1348` and unread; `euthanize_livestock` is Manual-only `animal-care.ts:1581` |
| Poultry lifecycle actions | yes | partial | no | `action-catalog.ts:653-721`; results open in the generic `ActionDialog` |
| Year-boundary carry-over | no | no | no | No frontend reads prior-year batch, mortality or removal history |
| Reconcile the processing load once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:3`; no batch-level reconciliation |

## Gaps

- Feed conversion is the prompt's central teaching number, and it is nowhere. The growth curve defines `feedConversionRatio` and `feedConversionAtWeight` (`livestock-growth.ts:28`, `livestock-growth.ts:194-204`, `livestock-growth.ts:363-364`), but no observation field or component publishes it.
- Mortality has no data path: the herd observation carries no deaths, and the deadstock deadline is buried in the Market desk's `EngineSlice` (`observe.ts:2005-2012`, `market-desk.tsx:726`), so the mortality card and its compounding disposal charge cannot be built from the Animals desk.
- `poultryBatches` is already projected with phase, bird count, placement day and shell quality (`observe-views.ts:3405-3443`, `observe-views.ts:3521-3523`) and is never rendered.
- The brooder is invisible: `brooderTempC` lives on herd state (`herd-state.ts:314`) but is not in `HerdObservation` (`observe.ts:1254-1356`), and there is no guided brooder check.
- The maturity gate is fully computed - minimum market days, kg remaining, and the late-sale feed-waste flag (`livestock-sale-gate.ts:707-742`) - but the player only meets it as a generic tool refusal.
- Processor capacity and the double-booking refusal exist in the engine (`livestock-processing.ts:110-171`) with no queue surface.
- The guided catalog has no phase-ration verb and no depopulate verb; the phase switch and depopulation are Manual or hidden (`action-catalog.ts:653-721`).
- `standstill` (`observe.ts:1345-1348`) has no banner, so an HPAI order looks like a freeze.
- The empty state is generic ("No herds on the farm yet.", `animals-desk.tsx:934-935`) instead of naming chicks, the hatchery, the broiler house and the brooder.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the broiler batch card -> House page. The card shows the bird glyph, head, age, a phase chip, a mortality chip and one care badge.
- **House header:** head, age in days, average weight, phase, feed conversion with the last change, mortality today and to date, withdrawal and quarantine chips.
- **Brooder and litter card (Home):** brooder temperature against the 24-35 °C band, litter condition bar, ammonia only where the engine publishes it, and one action per problem with cost.
- **Phase card (Feed):** current phase against age, the ration components, and a switch preview that states the penalty before confirm.
- **Mortality card:** deaths today, a 14-day trend, the pickup action and the disposal cost that posts. The card never celebrates a pickup.
- **Weigh day:** one deliberate moment when the average weight ticks to the settled number and the FCR updates with it.
- **Processor queue (Processing):** booked slots, remaining capacity, minimum market age, the late-sale window and the discount preview.
- **Sale gate:** immature days and kg remaining, late-sale warning, withdrawal refusal with release path, grade quote labelled estimate.
- **Disposal card:** uncollected mortalities, tonight's charge, the next compounding step, and disposal options.
- **Primary flow:** House page -> brooder or litter chip -> action -> cost preview -> confirm -> watch the condition bar settle and the health debit stop -> return to the batch with the mortality trend still visible.

## Data and server needs

- Publish `feedConversionRatio` (current and at market weight) on the herd observation from `livestock-growth.ts:363-364`.
- Add mortality (today, to date, trend) and the disposal charge to a batch slice; the deadstock data already exists in the sales observation.
- Render `poultryBatches` (`observe-views.ts:3405-3443`) in the Animals desk.
- Add `brooderTempC`, litter condition and ammonia (where available) to `HerdObservation` (`herd-state.ts:314`).
- Surface `IMMATURE_BATCH` days and kg remaining plus the late-sale flag from `livestock-sale-gate.ts:707-742` at the batch, not only in a refusal.
- Expose the processor slot ledger and remaining capacity (`livestock-processing.ts:143-171`).
- Project `readiness.herdCare` (`observe.ts:3929`) and `standstill` (`observe.ts:1345-1348`) for the care and standstill cards.

## Accessibility

- Keyboard: batch list -> House page -> tablist (Arrow/Home/End in `animals-desk.tsx:608-626`) -> action -> confirm; focus is trapped in the dialog (`action-dialog.tsx:64`).
- Phase, disease, withdrawal and standstill are icon + text; tone is never the only encoding (`animals-desk.tsx:55-61`).
- Units in kg, g, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:89-98`).
- Reduced motion: the growth gauge, FCR number and weigh-day count settle instantly; no flashing on a mortality or heat event.
- Mortality and disposal are readable with sound off and at 200% text zoom; the depopulation preview is never timed.

## Player mental model and learnability

- **Prerequisites:** chicks need warmth, clean litter, water and the right feed phase; a batch is sold as a group.
- **Likely misconception:** "more feed makes more meat." Feed conversion shows feed per kilogram of gain, and a missed phase or a heat spike makes that number worse.
- **First success:** a batch that reaches market weight with a good grade.
- **Teaching order:** brooder -> water and feed -> phases -> litter -> heat -> mortality -> processing -> disposal.
- **Safe practice:** practice mode; a phase switch is previewed with its penalty; a delivery is previewed.

## Usability risks

- **A late batch looks the same as an on-time one** - prevention: the header shows the late window and the discount preview; recovery: deliver now or accept the discount.
- **Mortality is read as noise** - prevention: the mortality card shows the trend and the compounding disposal charge; recovery: pick up and dispose.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and days remaining; recovery: a link to the health board.
- **Trust risk: the grade quote is an estimate until the processor settles** - prevention: label the estimate and its factors; recovery: the ticket shows the final grade.

## Emotional experience and pacing

- **Before:** the buzz of a new batch.
- **During:** the heat of grow-out, and a mortality spike that demands a decision.
- **After:** pride at a clean load, or the sober accounting of a condemned one.
- **Peak and ending:** weigh day is the peak; the processor ticket is the ending. Remove grind, keep care.

## Juice and feedback moments

- **Chicks placed** (level 3): the brooder fills and the count settles; reduced motion: static count; sound: chirps, opt-in.
- **Weigh day** (level 2): the average weight ticks to the settled number and the FCR updates with it; reduced motion: final numbers; sound: none.
- **Load settles** (level 3): grade, kilograms and deductions land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.
- **Mortality pickup** (level 1): the counter drops and the disposal cost posts; reduced motion: static counter; sound: none.

## Open questions

- Should the hatchery be required or optional for a first batch?
- How visible should ammonia be when the engine only publishes litter condition?
- Should the late-sale discount be soft or sharp for a first-time player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Density above the cap refuses placement and prices welfare.
- [ ] A missed or abrupt phase switch shows the penalty and the feed-conversion loss.
- [ ] Heat and water failure reduce intake and raise mortality visibly.
- [ ] A rejected load is refused at every outlet and the batch stays inspectable.
- [ ] Late delivery shows the discount before the confirm.
- [ ] Disposal charges are visible and do not compound unseen.
- [ ] HPAI standstill and depopulation are shown with their limits and the history kept.

## Core dependencies (out of scope)

- Growth curves, feed conversion, phase penalties and mortality are engine calibration; the UI displays them.
- Grade, minimum and late market days, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - Feed conversion is the prompt's central teaching number, and it is nowhere. The growth curve defines `feedConversionRatio` and `feedConversionAtWeight` (`livestock-growth.ts:28`, `livestock-growth.ts:194-204`, `livestock-growth.ts:363-364`), but no observation field or component publishes it.
  - Mortality has no data path: the herd observation carries no deaths, and the deadstock deadline is buried in the Market desk's `EngineSlice` (`observe.ts:2005-2012`, `market-desk.tsx:726`), so the mortality card and its compounding disposal charge cannot be built from the Animals desk.
  - `poultryBatches` is already projected with phase, bird count, placement day and shell quality (`observe-views.ts:3405-3443`, `observe-views.ts:3521-3523`) and is never rendered.
  - The brooder is invisible: `brooderTempC` lives on herd state (`herd-state.ts:314`) but is not in `HerdObservation` (`observe.ts:1254-1356`), and there is no guided brooder check.
  - The maturity gate is fully computed - minimum market days, kg remaining, and the late-sale feed-waste flag (`livestock-sale-gate.ts:707-742`) - but the player only meets it as a generic tool refusal.
  - Processor capacity and the double-booking refusal exist in the engine (`livestock-processing.ts:110-171`) with no queue surface.
  - The guided catalog has no phase-ration verb and no depopulate verb; the phase switch and depopulation are Manual or hidden (`action-catalog.ts:653-721`).
  - `standstill` (`observe.ts:1345-1348`) has no banner, so an HPAI order looks like a freeze.
  - The empty state is generic ("No herds on the farm yet.", `animals-desk.tsx:934-935`) instead of naming chicks, the hatchery, the broiler house and the brooder.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
