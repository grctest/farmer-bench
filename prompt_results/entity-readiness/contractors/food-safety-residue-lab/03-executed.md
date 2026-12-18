# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Dispatcher routes to real handler | `invokeTool` → `invokeToolCore` normalizes keys (`normalizeToolArgKeys`) then `tool.invoke` (`tools.md#Dispatcher sessions`, `dispatcher.ts#invokeToolCore`); the three lab tools are ordinary `ToolDefinition.invoke` handlers (tool:207,410,459) | source-verified |
| Closed-schema validation | `run_residue_test` hand-written schema `additionalProperties:false` (tool:193-206); `validateToolArgs` enforces it at invoke | source-verified |
| Synchronous mutation | Payment + persistence are done inside `runResidueTest` (tool:282-363); no deferred work order is created | source-verified |
| Idempotency by lot | `persisted?.tested === true` returns `alreadyTested:true`, `feeCents:0`, `feePosted:false` and the unchanged result (tool:245-263); `withPersistedResidueResults` skips any lot that already has a result (`food-safety.ts:406-425`); repeat tests cannot stack results or double-charge | source-verified |
| Real handler, not a notice | fee uses `postLedgerEntry` (`tool:283`) and result is written to `inventory[].residueTestResult` (`:282`); fine writes `marketSalePaths.residueFinePosted` (`:356`) and a compliance violation via `recordViolation` (`:315`, `compliance.ts:1064`) | source-verified |
| Sale-side execution has live callers | `residueTestAcrossLots` invoked by `sell_product` (`markets.ts:1054`), `sellLivestockProduct` (`registry-livestock-sales.ts:799`) and `get_residue_status` (`quotes.ts:847`) with real `matchingWithdrawalActive` and per-lot `lotWithdrawalProbe` | source-verified |
| Night/settlement caller | Withdrawal and quarantine clocks advance in the tick systems invoked by `runTick` (`tick.ts:83-119`); Night compliance sweeps see the `residue_test` violation (`compliance.ts#ViolationKind` `residue_test` at :802, fine band :830) | source-verified |
| Rejection is non-destructive | all refusal branches return `{ state, code, data }` with the original state (tool:215-243, 410-432, 470-480) | source-verified |

## Complete trace

- **Public tool/action + schema:** `run_residue_test` / `cancel_residue_test` / `clear_honey_residue`, closed schemas at tool:193, 401, 450.
- **Registration/availability predicate:** `registry.ts:154`, `registry.ts:1054`, phase `M/A/E`.
- **Handler:** `runResidueTest` (tool:207), `cancelResidueTest` (tool:410), `clearHoneyResidue` (tool:459); sale handlers `sellLivestockProduct`, `sell_product`.
- **Engine mutation:** `withPersistedResidueResults`, `postLedgerEntry` fee, conditional fine ledger, `recordViolation`, apiary colony flag clear.
- **Scheduler/Night caller:** lab actions are synchronous; withdrawal clock is tick-driven (`tick.ts:83`); Night compliance inspection can later price the recorded violation.
- **Persisted state & invariants:** `residueTestResult` (`invariants.ts:473`), `residueFinePosted` (`invariants-extra.ts:3187`), apiary flag (`invariants-livestock.ts:742`).
- **Observation/alert:** `get_residue_status` uses the identical `residueTestAcrossLots` call, so the read and the sale cannot diverge; `result.data` echoes `enablingTool: 'get_residue_status'` (tool:379).
- **Ledger/NAV settlement:** fee posts once; fine guarded (see FSL-01); residue NAV bucket reads the persisted result (`scoring.ts:712-731`).
- **Exact source symbol:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`.

## Assessment

**Pass with caveats.** Dispatch, validation, idempotency and real mutation are present. Caveats: the mutation's fine is conditional on cash (FSL-01, stage 6); the screen cannot produce a positive antibiotic result (FSL-04, stage 4); the apiary clearance handler ignores its advertised `verified` flag (FSL-02, stage 5).
