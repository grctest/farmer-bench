# Stage 9 — Settlement and ledger/NAV

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| One `contractor_expense` debit + cash credit at `ratePerAcre×acres` | `machinery.ts:2942-2954`; `coop-system.ts:1158-1179` | source-verified | Present |
| No second charge at any work-order step | completion helper mutates forage only | source-verified | Present |
| `scoreFarmRun` counts expense and real feed inventory | `scoring.ts:968-1010`; `navAssetTotalCents:1022-1042` (`inventory`) | source-verified | Present |
| +2 honoured once | `machinery.ts:2998-3011`; `coop-system.ts:1171-1198` | source-verified | Present |

## Trace
The hire charge is `ratePerAcre*field.acres` (`machinery.ts:2510`) posted once (`2942-2954`) or locked at hire and posted once at Night (`coop-system.ts:902-903,1158-1179`). A `forage_field` completion writes a lot but posts no second hire fee (`forage.ts:993-1036`). Cash is recomputed from `accountBalanceCents`; postings are balanced (`ledger.ts:141-199`). The Night notice states recorded-only semantics where applicable (`coop-system.ts:1190`), which is false for immediate hires that created a lot (BA-02).

## Verdict
**Functional** — no double charge or money mint found.
