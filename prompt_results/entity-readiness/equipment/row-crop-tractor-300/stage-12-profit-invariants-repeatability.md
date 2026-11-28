# Stage 12 — Profit, invariants and repeatability — Row-crop tractor (300 hp)

Gate classification: **Technical pass / economics not established**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: hours/condition/service/calibration persist | `engine/machinery.ts`; `engine/machinery-system.ts:516-529` |
| source-verified: ledger/scoring/invariants include asset and costs | `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants` |
| source-derived: 21-day lead and 26 L/h burn affect costs | `catalog/data/equipment.json`; `engine/machinery.ts:1152,223,855` |
| not re-probed: fixed-seed 365-day run | none |

## Trace

A second season sees carried hours, condition and clocks; Night maintenance/lay-up/odometer/cold exposure run each season. All mutations are state-derived and integer, and guard paths fail safely (Stages 3, 6, 8, 11). `assertStateInvariants` bounds machine fields and `scoreFarmRun` includes the asset and costs. F-EQ-01/F-EQ-03 remain Low residual caveats. Economic viability is not established by source-derived costs alone and no fixed-seed season was probed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.
