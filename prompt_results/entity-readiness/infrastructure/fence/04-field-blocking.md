# Stage 4 — Field blocking and work gating

**Stage verdict: Fully functional**

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**.

> **Scope clarification (source-derived, not a defect).** `infrastructureBlocksField` / `infrastructureFieldGate` are deliberately **drainage/access-only** (`DRAINAGE_ASSET_KINDS = ditch, culvert, lane, field_entrance`; `infrastructure-service.ts:164–169`). A failed fence does **not** block generic field work; its work consequence is (a) refusal of pasture/grazing assignment and (b) raised theft loss. This matches `lat.md/land-water.md` "Drainage" ("blocks field work only for failed access/drainage assets of those kinds") and "Farm utilities" ("failed fences/gates refuse pasture assignment"). The prompt's phrase "block work" is satisfied by the grazing/work-order gating below, not by a drainage-style field pause.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | `assign_pasture` (housing domain) is the fence-sensitive work action; generated schema admits field/animal ids. Support reads: `get_infrastructure_status` (`blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool`) and `get_structure_status`. |
| Registration / availability predicate | `assign_pasture` is gated by `hasDomain(state,'livestock')`; infrastructure reads are phase `'*'`. `availableToolsForState` applies no hidden prerequisite to the fence itself. |
| Handler | `housing.ts#pastureAssignmentGate` (`housing.ts:575–604`) calls `failedInfrastructureKinds(state, fieldId)` (`:589`). |
| Engine mutation | No new mutation at gate time; it refuses before any herd move. `failedInfrastructureKinds` (`infrastructure-assets.ts:1234–1245`) selects failed assets whose `fieldId` matches or is unscoped. |
| Scheduler / Night caller | Generic field-work pause uses `infrastructureFieldGate` + `infrastructureBlocksField` in `scheduler/index.ts` (`:968–979`, `:1250`, `:1812`, `:1890`); it names `failedKinds`/`failedAssetIds` and `scope` in the reason and is drainage-only by design. |
| Persisted state / invariants | `asset.failed`, `asset.fieldId` are bounded by `assertInfrastructureState` (`:3032–3047`). |
| Observation / alert | `PASTURE_ASSET_FAILED` with `enablingTool: 'repair_infrastructure_asset'` (`housing.ts:591–595`). `get_infrastructure_status` publishes the same gate for a field-scoped fence (`:453–466`). |
| Ledger / NAV settlement | None at gate time; repair then posts cash and recovers NAV (stages 5, 9). |
| Exact source symbols | `failedInfrastructureKinds` (`:1234`), `infrastructureBlocksField` (`:1247`), `infrastructureFieldGate` (`infrastructure-service.ts:302`), `housing.ts:589`, `scheduler/index.ts:968`. |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — one assign-pasture gate and one field gate authority | source-verified | `housing.ts`, `infrastructure-service.ts#infrastructureFieldGate` |
| Reachable | PASS — gate is reached with a failed fence holding matching or unscoped field scope | source-verified | `failedInfrastructureKinds:1238–1244` |
| Executed | PASS — `PASTURE_ASSET_FAILED` refusal; scheduler pause names ids/kinds for drainage failures | source-verified | `housing.ts:589–596`, `scheduler/index.ts:974–979` |
| Effective | PASS — failed fence physically blocks grazing assignment; repair clears the gate | source-verified | `repairInfrastructureAsset` clears `failed` (`:1015–1025`) |
| Observable / recoverable | PASS — specific code plus `repair_infrastructure_asset` enabling tool | source-verified | `housing.ts:593–594` |
| Settled / durable | PASS — block derives from persisted `failed` flag, survives ticks | source-verified | `assertInfrastructureState` |
| Repeatable / economical | PASS technically; no double-charge on gate | source-verified | `housing.ts` gate is read-only |

**Finding links:** none.
