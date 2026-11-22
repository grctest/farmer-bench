# Stage 5 - Stop breaches

**Question:** does writing a stop rule price a worked-through breach, and does stopping early cost rebook hours?

## Intended behavior

`lat.md/compliance-trade#Application label checks` names `priceSprayStopBreach` as the charge for stop-rule breaches. `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach` (`:240-258`) compares observed field weather against `stopRule.windKphMax` and `stopRule.rainRisk`; `weatherForSprayStop` (`:226-238`) reads `fieldWeather` on the completion day and converts wind to kph. `priceSprayStopBreach` (`:266-316`) is designed to record a `spray_drift` violation via `recordViolation`, route through `applySprayDriftComplaints`, and return `SPRAY_STOP_COST_HOURS = 2` rebook hours when the pass breached, or leave state untouched when clean.

## What works now

- Both helpers work when called directly on current code. Seed-1 probe with a ticket `stopRule:{windKphMax:1, rainRisk:0}` and observed weather `{windKph:10.8, precipMm:3.8}`: `sprayStopBreach` returned `breached: true, reasons: ["wind","rain"]`; `priceSprayStopBreach` returned `breached: true, stopCostHours: 2` and grew `extendedSystems.compliance.violations` from 0 to 1. With a non-breached or absent rule it returns the input state untouched (`:290-297`).
- The ticket parser validates cutoffs strictly: `parseSprayStopRule` (`:413-454`) refuses non-object rules, non-finite values, and negatives, and accepts `windKphMax`/`wind_kph_max`/`windMaxKph` and `rainRisk`/`rain_risk`/`rainMmMax` aliases.
- `stopRule` is the one precision field the dispatcher validation schema accepts, and it is stored on `effectData` (seed-1 probe: `WO-001 effect: {kind:"spray_field", ..., stopRule:{windKphMax:12}}`).

## What is broken or missing now

1. **No live caller evaluates the rule (F-03, High).** `priceSprayStopBreach`, `sprayStopBreach`, and `weatherForSprayStop` have zero callers in `src/`; only unit tests call them. `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:450-753`) never compares completed-pass weather with `effectData.stopRule`, so a spray that worked straight through a 40 kph wind or a downpour pays no stop-breach charge and records no `spray_drift` violation from the stop rule.
2. **The 2 rebook hours never post.** `SPRAY_STOP_COST_HOURS` and `sprayTicketReworkHours` are unused outside tests; stopping (or being forced to stop) carries no labour cost, so there is no economic tradeoff between stopping early and working through a breach.
3. **Read-back confirmation is inert.** `readBack.confirmed` drives the completeness score and the 0.5 drift factor in helpers, but no live path reads it; the `formatSprayStopRule` instruction wording is likewise unused at settlement.
4. **No breach state surfaces.** No tool reports whether a completed spray breached its own cutoff; `buildObservation` has no stop-breach field (stage 1, F-08), so the agent cannot learn that a ticket was violated.

## Exact fixes

- In `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, immediately before the existing `applySprayDriftComplaints` call at `:718`, call `priceSprayStopBreach({ state, order, field: sprayedField, effectData, completedClock, seed })`. Use the returned `state` as the base for the existing drift path; if `breached`, emit a `SPRAY_STOP_BREACH` notice listing `reasons` and post `stopCostHours` at a published wage to `repairs` or a dedicated `spray_ticket` account.
- When `effectData.readBack?.confirmed === true` and the ticket is complete, treat the pass as stopped at the cutoff: apply efficacy only up to the stop and charge `SPRAY_STOP_COST_HOURS`; when a breach is worked through, apply the existing violation/complaint penalty. This is the economic choice the persona exists to make.
- Add a `stopBreach` view (rule, observed weather, reasons, charges, rebook hours) to `get_work_orders`/`get_spray_ticket_status` and to `src/farmbench/engine/observe.ts#buildObservation` so breaches are visible the next round.
