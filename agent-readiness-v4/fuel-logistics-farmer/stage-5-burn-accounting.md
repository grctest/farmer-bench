# Stage 5 — Burn accounting (v4)

**Works now (improved).** Scheduler fuel cost is computed from actual burn litres and the bulk-tier delivered price times the shock multiplier (`src/farmbench/engine/scheduler/index.ts:1162-1174`), replacing the v3 flat $12/h. Weight uplift on heavy machines is live (`src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct:687`), and the physical tank is drawn down by `machinery-system.ts` with the reserve floor.

**Still-open (F-02 residual).** The posting remains `{fuel debit, cash credit}` alongside purchase-time `fuel_expense` (`:1175-1190`); no inventory asset credit, so cash is effectively charged through two tracks. Source-verified, runtime not re-probed.

**Fix.** Debit `fuel`, credit the diesel inventory asset at marginal delivered price, and expose the active cost model; see `findings-and-fixes.md#F-02`.
