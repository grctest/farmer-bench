# Gate 4 — Propagating

Verdict: **Partially verified**.

| Spread path | Mechanism | Symbol | Evidence |
|---|---|---|---|
| Feed → herd | ration intake/health | `evaluateRation`, `herdRationStatus` (`engine/livestock-ration.ts`) | source-verified (symbols) |
| Milking → herd | mastitis/SCC uplift | `mastitisSccUplift`, `milkSccDiscountFactor` (`engine/dairy-operations.ts`) | source-verified (symbols) |
| Tank → sale | dump/spoilage | `tankDumpNotice`, `dumpedMilkLossCents` (`dairy-operations.ts`) | source-verified (symbols) |
| Health programme | scheduled tasks | `scheduleHealthProgramme`, `dueHealthTasks` (`engine/herd-health-programme.ts`) | source-verified (symbols) |

Herd-wide and processor-refusal propagation was not traced end-to-end (not re-probed).
