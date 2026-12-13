# Stage 7 - Profit and repeatability

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Settled once | Pass | build, stocking, care, aeration, treatment, repair, mortality disposal and sale each post one balanced ledger entry and re-derive `finance.cashCents` from the posted ledger | `animal-enterprises.ts:1166-1181,1242-1274,1487-1506,1629-1648` | source-verified |
| NAV holding basis | Pass | pond structure is a `structures[]` row (condition-scaled), fish lots are inventory at book value, cash from the ledger | `src/farmbench/engine/scoring.ts:805-840,470-481` | source-verified |
| NAV forced basis | Pass | forced-liquidation haircuts include inventory and structures; the pond structure is an asset with resale basis | `scoring.ts:1085-1120,1270-1276,1399-...` | source-verified |
| Pond condition bucket | Pass | `pondStructureConditionCents` prices the pond share of structure write-down, reconcilable with `repairFishPond` | `scoring.ts:483-513` | source-verified |
| Terminal scoring | Pass | `scoreFarmRun` resolves holding vs forced-liquidation basis and bankruptcy; no run executed | `scoring.ts:1320-1399` | source-verified |
| Year boundary | Pass | growth, stocked stamps and maturity use absolute ordinals; carry-over harvest stays legal in early next-year days | `animal-enterprises.ts:375-425,433-443` | source-verified |
| Second cycle | Pass | harvest clears stocking fields and keeps the pond structure; `stock_fish_pond` accepts the pond again in season | `animal-enterprises.ts:1202-1281,1380-1445` | source-verified |
| Season fit | Pass | 120-night grow-out fits the 271-day window (days 60-330); a second 120-day cycle also fits if the first is harvested by day ~180 | `lifecycle-chains.ts:318-322`; `animal-enterprises.ts:55` | source-verified arithmetic |
| Guard paths | Pass | every refusal returns before mutation with a specific code (except the AQ-01 order race and AQ-02 dead-end lot) | stages 2-6 | source-verified |
| Terminal run | Not verified | no fixed-seed 365-day run | rules forbid suite/probes | runtime not re-probed |
| Economics | Not established | see arithmetic below; prices provisional | `animal-enterprises.ts:52-114` | source-derived arithmetic |

## Economic arithmetic (per stocked acre, provisional prices)

Inputs (source): capital 400,000 c/acre; fingerlings 200 c + feed 100 c each;
cap 500/acre; 1.5 lb per fingerling; 500 c/lb; grade A x1.1, B x1.0, C x0.85;
care 500 c/visit; daily mortality 0.5% x (1+stress).

| Cycle | Cost | Revenue at full maturity | Net before capital |
| --- | --- | --- | --- |
| 1st, 100% survival, A | 400,000 capital + 150,000 stock + care | 412,500 | about -138,000 to -198,000 with care |
| 1st, 40% survival floor, B | same | 150,000 | deep loss |
| 2nd, 100% survival, A | 150,000 stock + care | 412,500 | about +200,000 |

So one cycle does not repay the pond capital even at the best grade; two
cycles in one season can. Survival, care regularity and grade are the swing
variables, and a neglected pond (survival floor 40%) is loss-making. This is
arithmetic on provisional anchors, not a simulated 365-day result, and
hired-worker wages are not included.
