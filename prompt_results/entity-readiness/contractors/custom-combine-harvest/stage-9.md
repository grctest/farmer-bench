# Stage 9 — Settlement and ledger/NAV

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| One `contractor_expense` debit and cash credit at `ratePerAcre×acres` | `machinery.ts:2942-2954,3001-3006`; `contractor-capacity.ts:2374`/`machinery.ts:2510` | source-verified | Present |
| No second charge at work-order completion | completion functions only mutate field/inventory | source-verified | No second posting found |
| `scoreFarmRun` counts expense/grain | `scoring.ts#scoreFarmRun:968-1010`; `navAssetTotalCents:1022-1042` | source-verified | Cash/inventory included in NAV |
| Ledger balanced / post-once | `ledger.ts#postLedgerEntry:141-199`; `coop-system.ts:902-903` (notice-id guard) | source-verified | Present |

## Trace
Immediate: `costCents = round(ratePerAcre*field.acres)` (`2510`), posted once via `postLedgerEntry` (`2942-2954`) with cash recomputed from `accountBalanceCents` (`3003`). Booked: `amountCents` is locked at hire (`2409`), settled once at Night (`coop-system.ts:1158-1199`) with a `NOTICE-CONTRACTOR-BOOKING-<id>` id guard (`902-903`). Reputation +2 is applied at both the immediate (`machinery.ts:2998-3011`) and Night-settled (`coop-system.ts:1171-1198`) paths — the prior report's "no +2 on settlement" is stale (CH-08). Grain from the real harvest enters inventory through `applyHarvestCompletion`, which `navAssetTotalCents` prices.

## Verdict
**Functional.** No money-mint or double-post path was found for this service.
