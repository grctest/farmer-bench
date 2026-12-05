# 59 Stage 4 — Tillage interaction

Gate verdict: **Partial** (source-verified). No `till_field` tool exists — correct public path is `start_work_order operation=till` + `activate_work_order`.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `set_tillage_system` `M/A/E`, closed enum via `isTillageSystem` | order 24.5 | stamps `field.tillageSystem` | field strategy | `tillagePolicySettlement` per tick | `tillageSystem` | field status | none at set time | `tools/registry/field-work.ts:1570`; `engine/tillage-policy.ts#TILLAGE_POLICIES:23,#tillagePolicyFor:68` | source-verified | Pass |
| `start_work_order operation=till` + `activate_work_order` `M/A/E` | scheduler orders 10/12 | `createOperationWorkOrder`→activation; no-till/strip-till refusal via `tillageSystemForbids` (`TILLAGE_FORBIDDEN_OPERATIONS`) | work order | scheduler completion `applyFieldOperationCompletion` | residue/compaction/deepCompaction/rootingDepth, seedbed stamps, lime incorporation | paused/refusal reasons | fuel×policy multiplier, wear once | `engine/crop-operations.ts:1683-1849`; `engine/tillage-policy.ts:75-103` | source-verified | Pass |

Verified effects settle once through completion: residue retention by policy, compaction relief vs wet smear (`wetBase` +0.15 saturated, `compactionRetention`, deepReef via `deep_till`), erosion via nightly settlement, lime incorporation flip to `incorporated` with +gap credit. Policy multipliers: conventional 1/1/0.5/1 … no_till fuel 0.05, residue 0.9, compactionFactor 0.7.
