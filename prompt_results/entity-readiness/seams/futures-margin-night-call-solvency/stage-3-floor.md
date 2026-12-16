# Stage 3: Floor

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Floor published in `nightlyPositionMarks` and observation | `market-system.ts:1877-1891`; `observe-views.ts:1383-1402` |
| Reachable | Open position with a mark | same |
| Executed | `futuresMaintenanceFloorCents` = notional × maintenance rate × standing factor | `market-system.ts:1238-1247` |
| Effective | Lower standing widens the floor (`(1 + (50 − score)/500)`) | same |
| Observable | `marginCallRisk` and `marginCallAmountCents` | `observe-views.ts:1401-1402` |
| Settled | No cash | same |
| Repeatable | Pure over state | same |

## Trace and notes

- The enforced floor in `enforceFuturesMaintenance` (`market-system.ts:1369`) and both readouts call the same function with the same mark, so the readout and enforcement agree on the floor.
- A poor standing factor above 1 raises the floor; a good standing lowers it.

Findings: none.
