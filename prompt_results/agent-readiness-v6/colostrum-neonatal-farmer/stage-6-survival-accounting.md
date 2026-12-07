# Stage 6 — Survival accounting

Trace births, colostrum coverage, neonatal mortality, head/value changes,
movement records and sale eligibility through weaning.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_herd_status`, `get_livestock_movements` |
| Reachable | Pass (source) | Night herd pass |
| Executed | Pass (source) | `advanceHerdForTick` (`livestock-tick.ts`) → mortality helpers |
| Effective | Pass (source) | `colostrumMortalityInputs` drives neonatal cover (`livestock-tick.ts:1256`) |
| Observable/recoverable | Pass (source) | Withdrawal/sale-eligibility on herd row (`foundation.ts:365-437`) |
| Settled/durable | Pass (source) | Head/value removed once; `assertLivestock` (`state/invariants-livestock.ts`) |
| Repeatable/economical | Not re-probed | Second birth cycle not run |

## Trace

- **Handler.** Night tick: births via `recordHerdBirth`, sufficiency via
  `herdSufficiency`, mortality via `dailyMortality`/`settleMortality`, colostrum
  cover via `colostrumMortalityInputs`.
- **Engine mutation.** Head changes, movement records, value changes.
- **Scheduler/Night caller.** `createLivestockSystem` in the standard set.
- **Persisted state/invariants.** `assertLivestock`, `assertExpansionState`.
- **Observation/alert.** Sale eligibility (`checkLivestockSaleAllowed`) and
  withdrawal on the herd row.
- **Ledger/NAV.** Weaned head feeds sale/NAV (CN-F resolved).
- **Source symbols.** `recordHerdBirth`, `colostrumMortalityInputs`,
  `settleMortality`, `livestockSaleGate`.
- **Evidence class.** source-verified.

## Notes

CN-F is resolved: weaned-head accounting feeds sale/NAV. Repeatability across a
second birth cycle is unproven without a run. Stage verdict: **implemented,
runtime not re-probed.**
