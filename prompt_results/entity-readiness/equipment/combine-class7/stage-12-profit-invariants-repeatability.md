# Stage 12 — Profit, invariants and repeatability — Combine (used class 7)

Gate classification: **Technical pass / economics not established**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: hours/condition/365-day calibration clock persist | `engine/machinery.ts`; `engine/machinery-system.ts:516-529` |
| source-verified: ledger/scoring/invariants include asset and losses | `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants` |
| source-derived: fuel, rotor/cracked losses, rock damage, maintenance, repair, lay-up, sale | `catalog/data/equipment.json`; `engine/machinery.ts:1152,1374,1403,223,855`; `harvest.ts:394` |
| not re-probed: fixed-seed 365-day run | none |

## Trace

A second season sees carried hours, condition and the 365-day calibration clock; Night maintenance/lay-up/odometer/cold exposure and loss application run each season. All mutations are state-derived and integer, and guard paths fail safely (Stages 3, 6, 8, 11). `assertStateInvariants` bounds machine fields and `scoreFarmRun` includes the asset and losses. F-EQ-01/F-EQ-03 remain Low residual caveats. Economic viability is not established by source-derived costs alone and no fixed-seed season was probed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.
