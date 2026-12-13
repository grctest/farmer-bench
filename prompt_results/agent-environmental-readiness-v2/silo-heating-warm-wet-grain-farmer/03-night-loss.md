# Stage 3 - Night loss

Stage question: does `siloHeatingLossBu` debit bushels once per affected night rather than only emitting a risk alert?

## What works

- The Night pass computes the same `heating` predicate the readout uses, then debits `siloHeatingLossBu(quantity, 1 day, 0.002, prepMultiplier)` from the lot quantity (`src/farmbench/engine/market-system.ts:664-715`; `src/farmbench/engine/storage-logistics.ts:1150-1163`).
- The loss is priced into value: `valueCents = round(quantity x unitValueCents)`, and the storage-loss share feeds the grade-aging input (`src/farmbench/engine/market-system.ts:712-760`).
- The accounting is balanced: `postMarketRealizedLoss(next, clock, 'heating', heatingLossCents, 'inventory')` posts the realized loss, and the totals are exposed on the Night result (`src/farmbench/engine/market-system.ts:126-135`, `198-205`, `767-781`).
- A matching `SILO_HEATING` notice carries the realized bushels and cents and the `manage_storage` enabling tool (`src/farmbench/engine/market-system.ts:700-712`; `src/farmbench/engine/observe-alerts.ts:3839`).
- The notice and the loss cannot disagree inside one Night tick: both derive from the same `heating` boolean and the same `heatingLossBu` local.
- Prep and structure condition multiply the loss (`prepMultiplier` from `binPrepSpoilageMultiplier` and `failedStorageSpoilageFactor`, `src/farmbench/engine/market-system.ts:635-650`).

## What is broken or missing for an AI agent

- **The loss only applies to lots carrying a wet-holding limit.** `wetBin = lot.wetHoldingLimitHours !== undefined` (`src/farmbench/engine/market-system.ts:660-668`), so a warm wet lot without a published short-term window (profile window null) never heats, even at 25% moisture and long holding. The threshold gate is therefore really "wet clock AND thresholds" (SH-1 context).
- **The event the notice describes does not exist.** `SILO_HEATING_EVENT_PROPOSAL` (`src/farmbench/engine/storage-logistics.ts:1123-1144`) is never added to the events catalog (`src/farmbench/catalog/data/events/events.json` has no `silo_heating` row), so the "flare" never rolls and `siloHeatingRiskLots` has no production caller (SH-4).
- **Repeated nights are only discoverable through the notice list.** Each affected lot-night appends a notice with a per-day id (`NOTICE-SILO-HEATING-${year}-${day}-${lot.id}`), and the observation notice slice is bounded at 100 (`src/farmbench/engine/observe-views.ts:31`, `4560-4572`); a multi-bin heating spell can crowd out other notices. Minor, but an aggregate per lot would read better.
- **The agent learns the loss after it settles.** There is no pre-Night projected loss in the readout - only the boolean `siloHeatingRisk` - so the 0.2%/night figure and the prep multiplier are not visible before the debit.

## Verdict

The Night loss is real: bushels and value are debited, the ledger is balanced and the notice matches the predicate. The residuals are the wet-clock gate, the dead event, and the lack of a projected loss.
