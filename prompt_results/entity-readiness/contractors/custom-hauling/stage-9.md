# Stage 9 — Settlement and ledger/NAV

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| One `contractor_expense` debit + cash credit at `ratePerAcre×acres` | `machinery.ts:2942-2954`; `coop-system.ts:1158-1179` | source-verified | Present |
| Separate delivery path posts its own freight once | `crop-haul.ts:156-167` (`storage`/`cash` handling fee) | source-verified | Present |
| `scoreFarmRun` counts expense and real inventory change | `scoring.ts:968-1010`; `navAssetTotalCents:1022-1042` | source-verified | Present |
| +2 honoured once | `machinery.ts:2998-3011`; `coop-system.ts:1171-1198` | source-verified | Present |

## Trace
The hire charge is posted once for immediate or booked settlement (`machinery.ts:2510,2942-2954`; `coop-system.ts:902-903,1158-1179`). When grain genuinely moves, `applyHaulWorkOrder` adds a separate handling fee and transfers inventory value to a new elevator lot (`crop-haul.ts:156-226`); this is not a second hire charge. The Night settlement notice explicitly states recorded-only semantics when applicable (`coop-system.ts:1190`). Cash is recomputed from `accountBalanceCents`; each posting is balanced (`ledger.ts:141-199`).

## Verdict
**Functional** — no double charge or phantom receivable path found.
