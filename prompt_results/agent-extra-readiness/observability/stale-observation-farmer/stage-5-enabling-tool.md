# Stage 5 - Enabling tool

Confirm a stale or unusable reading names the tool that can refresh or apply it.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Alert carries an enabling tool | Pass | `ImageryAlert.enablingTool: 'order_imagery'` (`imagery.ts:354,377`) | source-verified |
| Prescription rejection names refresh tool | Engine: Pass / Tool surface: Fail (NEW-02) | `enablingTool: 'order_imagery'` (`imagery.ts:280`) but the handler returns only `{ orderId }` (`registry/imagery.ts:63-69`) | source-verified |
| No-zone rejection names a tool | Engine: Pass / Tool surface: Fail (NEW-02) | `enablingTool: 'soil_test'`, `args.samplingMode='precision_grid'` (`imagery.ts:294-301`) but the handler returns only `{ orderId }` (`registry/imagery.ts:63-69`) | source-verified |
| Enabling tool is registered | Pass | `order_imagery`/`soil_test` in registry; enabling names resolved through `enabling-tool-integrity.ts` | source-verified |
| Apply tool named when a fresh reading exists | Not named | alerts only mention `order_imagery` (`imagery.ts:377`) | source-verified |
| Message text names the tool | Field only | tool is a structured field, not prose | source-verified |

## Trace

- Every stale/expiring alert carries `enablingTool: 'order_imagery'`, and `get_imagery_status` also returns a top-level `enablingTool`.
- When a prescription is refused for expiry the failure data names `order_imagery` with a reason, so the agent can recover.
- When a field has no management zones the failure names `soil_test` and the required `precision_grid` sampling mode, which is the true prerequisite rather than a generic error.
- Gap (F-09-04, Low): nothing points the agent to `apply_imagery_prescription` once a fresh reading exists. The agent must infer it from the tool list. This is a discoverability gap, not a broken reference.
- Correction (enhancement pass, NEW-02): the engine's `enablingTool`/`reason`/`args` never reach the agent. `registry/imagery.ts:63-69` returns `{ orderId }` on every failure, so the recovery hints described above exist only inside `applyImageryPrescription`, not in the tool result.
