# Stage 9 — Settlement and ledger/NAV

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| One `contractor_expense` debit + cash credit at `ratePerAcre×acres` | `machinery.ts:2942-2954,3001-3006`; `coop-system.ts:1158-1179` | source-verified | Present |
| Enabling application does not charge twice | `coop-system.ts:770-775` (Night does not re-spray); chemical cost is a separate `crop_protection`/`inventory` posting in `applySprayWorkOrderCore:608-627` | source-verified | Two distinct costs, not a double hire charge |
| `scoreFarmRun` counts expense and quality change | `scoring.ts:968-1010`; `navAssetTotalCents:1022-1042` | source-verified | Cash/inventory in NAV |
| +2 honoured applied once | `machinery.ts:2998-3011`; `coop-system.ts:1171-1198` | source-verified | Present |

## Trace
The hire charge is `costCents = round(ratePerAcre*field.acres)` (`machinery.ts:2510`) posted once (`2942-2954`) or locked at hire and posted once at Night (`coop-system.ts:902-903,1158-1179`). The chemical itself is consumed from inventory and posted as `crop_protection`/`inventory` by `applySprayWorkOrderCore` (`crop-operations.ts:608-627`) — a separate, legitimate input cost, not a second contractor fee. Night explicitly avoids re-applying the spray (`coop-system.ts:770-775`). Cash is recomputed from `accountBalanceCents`; ledger postings are balanced (`ledger.ts:141-199`).

## Verdict
**Functional** — no double hire charge or money mint found.
