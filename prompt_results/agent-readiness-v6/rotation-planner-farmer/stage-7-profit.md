# Stage 7: profit (rotation-planner, v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `createPlantingWorkOrder`, `runScheduler`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `settledLotPriceCents` | `tools/registry-work-order-planting.ts`, `engine/scheduler/index.ts`, `engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/market-sale-paths.ts` | graded lots, caller-price rejection | source-verified |
| Settled | `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun` | `engine/ledger.ts`, `engine/scoring.ts` | dual-basis NAV | source-verified |
| Durable | `assertStateInvariants`, `assertFarmPlanState`, `assertTillageState` | `engine/state/invariants*.ts` | plan/history/lots survive year boundary | source-verified |
| Counterfactual | `v6-rotation-diversity-farmer` | `runner/lifecycle-drivers-environmental.ts:1659-1666` | harness proxy | committed-artifact |

## Trace

Work-order costs, biological yield, graded-lot settlement, inventory and dual-basis NAV are live, and invariants guard plan revisions, histories and lots across retries and year boundaries. Four-season history bounds are enforced in the history helpers. A diverse-versus-tight sequence comparison under one fixed seed was not executed, and the diversity advantage is priced only by a proxy lens, so economic viability is **not verifiable**; the reference driver's unprofitability (`README.md:3`) is whole-farm evidence, not a persona A/B.

Finding links: [R-02](../findings-and-fixes.md#r-02--the-live-harvest-path-drops-the-continuous-corn-ceiling-context), [R-03](../findings-and-fixes.md#r-03--diversity-is-a-readout-with-a-scripted-proxy-consumer-not-a-settlement-path).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) R-02, R-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
