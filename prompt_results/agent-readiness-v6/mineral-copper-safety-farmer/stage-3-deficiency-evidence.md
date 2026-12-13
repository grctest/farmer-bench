# Stage 3 - Deficiency evidence

Does `manage_livestock action=set_mineral_deficiencies` (aliases `set_deficiencies`, `record_deficiencies`) validate `deficiencyFlags`, and can caller flags create or clear economic/health effects without state-backed diagnosis?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Handler | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=set_mineral_deficiencies|set_deficiencies|record_deficiencies` | `deficienciesFollowup` | - | - | - | `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` | source-verified |
| Caller flags | `deficiencyFlags` / `flags` / `deficiencies` | parsed into `rawFlags` | **not used** - echoed as `ignoredArgs` | - | result `source: 'state-derived'` | same | source-verified |
| State-derived flags | - | `deriveMineralDeficiencies(herd)`: `minerals low` (cover < 2 days), `low condition` (< 2.5), `poor health` (< 60) | `setMineralDeficiencies(herd, flags)` (deduped, max 16) | `herd.minerals.deficiencyFlags` | returned | `src/farmbench/engine/livestock-nutrition.ts#deriveMineralDeficiencies`, `#setMineralDeficiencies` | source-verified |
| Economic/health effect | - | `deficiencySeverity` feeds health penalty; Night `applyMineralTick` clears flags | - | - | - | `#deficiencySeverity`, `#applyMineralTick` | source-verified |
| Chain audit | - | records a `livestock-herd/health` duty with `evidenceTool: manage_livestock` | `chainAudit.records` | - | - | `src/farmbench/engine/chain-audit.ts#recordChainAudit` | source-verified |

## Assessment

Caller-asserted deficiency labels cannot create or clear effects: the handler overwrites with state-derived flags and echoes the caller list. This confirms the prompt note's refutation of the prior "caller-forged deficiency flags" finding. No finding at this stage.
