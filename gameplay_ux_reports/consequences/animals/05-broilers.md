# Broilers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/05-broilers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the poultry herd page has a batch-finish panel, a batch lifecycle timeline, species chores and a generic sale gate, but feed conversion, the mortality trend, the phase switch, brooder and litter cards, the processor queue, the late-sale discount and disposal charges are not surfaced.

## What the prompt asks for

- See the baseline: batch id, head, age, weight, phase, feed and water reserves, litter condition, brooder temperature, density against the cap, health and mortality state, withdrawal and quarantine.
- Name the trigger: an overcrowded pen, wet or ammonia-laden litter, a missed brooder check, a water failure, a skipped phase switch, heat exposure without mitigation, or a sick bird.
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
| House header: head, age, weight, phase, mortality, withdrawal | partial | partial | no | `BatchPanel` `animals-desk.tsx:1240-1285`; `SpeciesHeader` `herd-plan.ts:1826-1852`; `herdSections` `herd-plan.ts:227-334` |
| Brooder and litter card | partial | partial | no | Bedding chip `animals-desk.tsx:2155-2159`; `assessBrooder` `livestock-ration.ts:662-690`; `ammoniaPpmForHerd` `livestock-husbandry.ts:1919`; no card |
| Phase card and switch penalty | partial | partial | no | Broiler phases `livestock-ration.ts:113-144`; ration switch clock `animals-desk.tsx:544-556`; no phase verb in `action-catalog.ts` |
| Feed conversion | no | no | no | Calibrated FCR `calibrated-livestock.ts:37-90`, `livestock-growth.ts:27-28`; no readout in the desk |
| Mortality and health card | partial | partial | no | Mortality computed per tick `livestock-tick.ts:1589-1599`; only global alert delta in the journal `feedback.ts:13-21`; disease chip `animals-desk.tsx:2149-2154` |
| Processor queue, minimum and late market window | partial | partial | no | `BROILER_MIN_MARKET_DAYS` `livestock-sale-gate.ts:111`, `BROILER_LATE_SALE_AFTER_DAYS` `livestock-sale-gate.ts:113`, gate logic `livestock-sale-gate.ts:718`, `livestock-sale-gate.ts:741`; capacity `livestock-processing.ts:75-247`; no queue card |
| Mortality pickup and disposal | partial | partial | no | `species-chore` verb `action-catalog.ts:1026-1034`; disposal compounding `livestock-husbandry.ts:1601-1643`; only an `EngineSlice` in Market `market-desk.tsx:1051` |
| Sale gate and grade estimate | partial | partial | partial | `saleGate` `herd-plan.ts:853-916`; `SaleGateBanner` `sale-gate-banner.tsx:35-99`; `beefCarcassGrade` `livestock-processing.ts:296` is beef, broiler grade sits in processing |
| Density against the cap | partial | partial | no | Housing gauge `animals-desk.tsx:3070-3105`; `capacityHead` `observe-views.ts:4133-4139`; `HERD_HOUSING_CAPS` `livestock-constants.ts:56` |
| Heat and water failure | partial | no | no | THI and heat danger `observe-views.ts:4180-4204`; `GrazingPanel` `animals-desk.tsx:1655-1711`; `stockWaterOutage` `livestock-husbandry.ts:1881`; frozen fraction `observe-views.ts:4205-4224` |
| Batch lifecycle | yes | partial | no | `LifecyclePanel` `animals-desk.tsx:936-976`; `poultryBatchTimeline` `herd-plan.ts:1747-1811`; `BROILER_GROWOUT_DAYS` `poultry.ts:32` |
| Year-boundary carry-over | no | no | no | History tab is current-session records only `animals-desk.tsx:2022-2028` |
| Receipt and reconciliation | partial | partial | no | Preview/receipt stages `action-dialog.tsx:86`, `action-dialog.tsx:427-443` |

## Gaps

- Feed conversion - the prompt's teaching number - is modelled (`livestock-growth.ts:27-28`, `calibrated-livestock.ts:143-159`) but never shown. `BatchPanel` lists weight, market readiness, product units and reserve days only (`animals-desk.tsx:1240-1285`).
- Mortality has no trend. It is computed in the tick (`livestock-tick.ts:1589-1599`) but the player sees only a global alert-count delta (`feedback.ts:13-21`), so a spike reads as noise.
- No phase card and no phase switch verb: phases are derived from age (`livestock-ration.ts:113-144`) and the `feed` verb is the only pen action (`action-catalog.ts:388-394`), so the abrupt-switch penalty cannot be chosen or previewed.
- Brooder temperature is never shown even though `assessBrooder` prices a cold or hot brooder (`livestock-ration.ts:662-690`); the brooder chore exists in the species-chore list but not its reading.
- Litter condition is a chip (`animals-desk.tsx:2155-2159`) with no ammonia reading despite `ammoniaPpmForHerd` (`livestock-husbandry.ts:1919`), no nightly debit explanation and no dedicated litter action.
- The minimum market age and the late-sale window are enforced by the gate (`livestock-sale-gate.ts:718`, `livestock-sale-gate.ts:741`) but the header shows no late-window badge and the delivery preview shows no discount.
- No processor queue: booked slots, remaining capacity and pickup windows are engine-side (`livestock-processing.ts:75-247`) and the delivery form is a bare `pickupDay` number (`action-fields.ts:878`).
- Disposal compounding is only in the Market engine dump (`market-desk.tsx:1051`); the mortality pickup chore does not show tonight's charge or the trend that caused it.
- Density is shown as a farm-wide housing gauge (`animals-desk.tsx:3070-3105`), not per house against the broiler cap with the welfare cost of crowding.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the broiler house card -> Herd page. The card shows head, age, a weight chip and one care badge.
- **House header:** head, age in days, average weight, phase chip, feed conversion with its target band, mortality today and to date, withdrawal chip.
- **Brooder and litter card:** brooder temperature against the 24-35 °C band with the `assessBrooder` verdict, litter condition, ammonia in ppm with its band, and the litter and brooder chore buttons.
- **Phase card:** current phase against age, the ration components, and the switch choice with the age each phase fits and the penalty priced beside it.
- **Mortality and health card:** deaths today, a small trend, disease severity, vaccination coverage, the compounding disposal charge and a pickup button bounded to today's deaths.
- **Water and heat card:** reserve days, frozen fraction, THI band and whether shade, shelter and water mitigation are active, with the mitigation action.
- **Processor queue:** booked slots, remaining capacity, the minimum market age, the late-sale window, and the discount in dollars before delivery confirms.
- **Sale gate:** weight and grade estimate labelled as an estimate, deductions, refusal code in words and the release action as a button.
- **Receipt:** a phase switch, a mortality pickup and a delivery each end on a receipt with the weight and FCR delta, the cost and the grade; a refused load keeps the code and release action until dismissed.

## Data and server needs

- Publish feed conversion per batch and its delta in the herd observation; the calibrated FCR exists in `calibrated-livestock.ts:143-159`.
- Carry the mortality trend, not just today's rate, from `livestock-tick.ts:1589-1599` into the batch view.
- Add brooder temperature, ammonia, litter condition and pen-condition band to the flock observation (`assessBrooder` `livestock-ration.ts:662`, `ammoniaPpmForHerd` `livestock-husbandry.ts:1919`).
- Publish the processor slot ledger, minimum and late market days and the discount preview to `TurnContext` (`livestock-processing.ts:75-247`, `livestock-sale-gate.ts:111-113`).
- Add the phase switch penalty preview from the ration seam (`livestock-ration.ts:454-489`).
- Keep the autonomy label; `farm-summary.tsx:305` renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: house board -> Herd page -> tablist (Arrow/Home/End, `animals-desk.tsx:1853-1871`) -> action -> confirm; focus is trapped in the dialog and Escape backs out (`action-dialog.tsx:217-224`).
- Phase, disease, withdrawal and standstill are icon + text, never colour alone (`animals-desk.tsx:180-186`).
- Numbers carry kg, g, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:214-223`).
- The mortality trend and phase table must stack at 360 px without horizontal scroll; the shared `LineTable` is currently two columns (`animals-desk.tsx:326-367`).
- Action and chore buttons are `size="sm"` at 28 px (`button.tsx:25`), below the 44 px target.
- Reduced motion: the growth gauge settles instantly; no flashing on a mortality or heat event.

## Player mental model and learnability

- **Prerequisites:** chicks need warmth, clean litter, water and the right feed phase; a batch is sold as a group.
- **Likely misconception:** "more feed makes more meat." Feed conversion must be visible, because a missed phase or a heat spike makes the number worse even when the bunk is full.
- **First success:** a batch that reaches market weight with a good grade.
- **Teaching order:** brooder -> water and feed -> phases -> litter -> heat -> mortality -> processing -> disposal.
- **Safe practice:** practice mode; a phase switch is previewed with its penalty; a delivery is previewed.

## Usability risks

- **A late batch looks the same as an on-time one** - prevention: the header shows the late window and the discount preview; recovery: deliver now or accept the discount.
- **Mortality is read as noise** - prevention: the mortality card shows the trend and the compounding disposal charge; recovery: pick up and dispose.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and the days remaining; recovery: link to the health board.
- **Trust risk: the grade quote is an estimate until the processor settles** - prevention: label the estimate; recovery: the ticket shows the final grade.
- **The phase penalty is discovered after the switch** - prevention: the preview compares current and new phase and prices the abrupt change; recovery: the receipt keeps the penalty and its date on the record.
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
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Density above the cap refuses placement and prices welfare.
- [ ] A missed or abrupt phase switch shows the penalty and the feed-conversion loss.
- [ ] Heat and water failure reduce intake and raise mortality visibly.
- [ ] A rejected load is refused at every outlet and the batch stays inspectable.
- [ ] Late delivery shows the discount before the confirm.
- [ ] Disposal charges are visible and do not compound unseen.
- [ ] HPAI standstill and depopulation are shown with their limits and the history kept.
- [ ] The phase switch is a labelled choice with each phase's age range and the abrupt-change penalty priced before confirm.
- [ ] Mortality pickup and thinning are bounded counts; the processor slot picker disables a booked slot and shows its booking.
- [ ] The delivery receipt shows weight, grade, deductions and cash; a refusal keeps the code and the release path.
- [ ] The house page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the phase and delivery dialogs open.

## Core dependencies (out of scope)

- Growth curves, feed conversion, phase penalties and mortality are engine calibration; the UI displays them.
- Grade, minimum and late market days, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
