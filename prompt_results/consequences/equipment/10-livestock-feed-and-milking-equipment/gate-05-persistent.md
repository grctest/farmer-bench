# Gate 5 — Persistent

Verdict: **Partially verified**.

Herd health, SCC, milk state and tank temperature live in persisted herd/dairy state (`src/farmbench/engine/dairy-operations.ts`); machine condition/hours/service on `MachineState` (`engine/machinery.ts`); calibration stamps on machines (`engine/calibration.ts`). Lay-up is year-scoped (`applyMachineLayUp`, `engine/machinery-system.ts`).

Year-rollover behaviour for SCC/spoilage/withdrawal was **not re-probed**; no reset is asserted or refuted.
