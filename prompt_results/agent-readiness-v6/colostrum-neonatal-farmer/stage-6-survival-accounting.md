# Stage 6 — Survival accounting

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do births, colostrum coverage, neonatal mortality, head/value changes, movement records and sale eligibility reconcile through weaning?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` (line 441), `#giveColostrum`, `#colostrumMortalityInputs`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (mortality settlement), `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Weaning | `src/farmbench/engine/livestock-growth.ts#weanEligibility`, `#weanedSaleProductId`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup`; premium transferred by `src/farmbench/tools/registry/animal-care.ts#removeHead` |
| Movement | `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` records births/deaths/sales within `HERD_MOVEMENT_CAP` 256
| Sale eligibility | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, withdrawal via `withdrawalTicksRemaining`
| Persisted state | head, value, colostrum counters, treatments, movements
| Ledger/NAV | mortality write-off and sale book-value entries post once; weaned premium counted by `src/farmbench/engine/livestock-value.ts#totalWeanedHeadPremiumCents`
| Invariant | `assertLivestock`, `src/farmbench/engine/state/invariants-foundation.ts#assertInventorySeams`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **partial** (colostrum itself unsettled, CN-D); Repeatable pass (second birth cycle resets the window by year).
