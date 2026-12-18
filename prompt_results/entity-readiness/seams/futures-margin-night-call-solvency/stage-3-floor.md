# Stage 3: Floor

Verdict: **Pass (fully functional)** · Evidence class: **source-verified**

The floor computation itself is correct and standing-aware. The two defects in the *call lifecycle* that consume this floor (deadline crossing the year boundary, and a call surviving a recovery) are tracked as F1 and F3 in [findings-and-fixes.md](findings-and-fixes.md) and detailed under Stage 4.

## Complete seam trace

| Item | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | Floor published by `get_futures_positions` and the observation position book; no caller can supply a floor | `quotes.ts:705-707`; `observe-views.ts:1394-1398` | source-verified |
| Handler | `futuresMaintenanceFloorCents(state, position, mark)` = `round(notional × _MAINTENANCE_MARGIN_RATE × standingFactor)` | `market-system.ts#futuresMaintenanceFloorCents:1231-1240` | source-verified |
| Mutation | Pure read; no state or ledger change | same | source-verified |
| Night caller | `enforceFuturesMaintenance` computes `floor` from the just-marked position and calls only when `equity < floor` | `market-system.ts#enforceFuturesMaintenance:1349-1363` | source-verified |
| Observation | `maintenanceFloorCents`, `marginCallAmountCents = max(0, floor − equity)`, `marginCallRisk = equity < floor` | `observe-views.ts:1394-1413` | source-verified |
| Ledger effect | None from the floor itself; a breached floor leads to a deposit (Stage 4) or a balanced liquidation (Stage 5) | `market-system.ts:1401-1408` | source-verified |
| Constants | `_MAINTENANCE_MARGIN_RATE = FUTURES_MAINTENANCE_MARGIN_RATE = 0.06`; neutral standing 50 yields factor 1 | `markets.ts:136`, `:156`; `market-system.ts:1237-1239` | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Floor appears in quote/observation readouts (`quotes.ts:705`, `observe-views.ts:1394`) |
| Reachable | Pass | Any open position at Night supplies a floor (`market-system.ts:1362`) |
| Executed | Pass | `notional = round(mark × quantityBu)` × 6% × standing factor (`:1236-1239`) |
| Effective | Pass | `standingFactor = (1 + (50 − score)/500)` from `getReputationScore(state, COUNTERPARTY.processor)`, so low standing widens the floor (`:1237-1239`) |
| Observable | Pass | `marginCallRisk`, `marginCallAmountCents`, `maintenanceFloorCents` disclosed (`observe-views.ts:1410-1413`) |
| Settled | Pass | Pure computation; no posting |
| Repeatable | Pass | Deterministic over state and mark |

## Trace and notes

- The enforced floor (`enforceFuturesMaintenance:1362`) and both readouts (`observe-views.ts:1394`, `quotes.ts:706`) call the **same function** with the same standing authority. At the Night enforcement moment the mark used is the one just persisted by `markFuturesToMarket` (`:554`), matching the same-day readout recomputation; the floor arithmetic therefore reconciles at enforcement time.
- The trigger condition `equity < floor` (`:1363`) is state-derived and never a caller amount.
- Divergence caveat is confined to the **deposit cure check**, which uses a persisted prior-Night mark while the readout/enforcement use a fresh mark; recorded as F2, not as a floor-formula defect.

Findings: none in the floor formula; see F1, F2, F3 in [findings-and-fixes.md](findings-and-fixes.md).
