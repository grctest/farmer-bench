# Stage 1 — Identity, catalog and acquisition

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / schema | structure status/build tools (`registry/infrastructure.ts`, `registry/machinery-logistics.ts`) | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified |
| Reachable | `registry.ts#availableToolsForState:714`; `scenario.ts#buildStartingState` | source-verified |
| Persisted state | `scenario.ts#STRUCTURES:109-123`; `storage-state.ts#StructureState` | source-verified |
| Handler / mutation | build/acquisition debits cash + owner hours once; unique IDs | source-verified |
| Invariant / ledger / observation | `tick.ts:103`; `ledger.ts:141`; `observe.ts:2377` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Tank 2000 L/80/300000¢ distinct | `scenario.ts:109-115` | source-verified | Exposed | PASS |
| Water 1 farmstead/70/500000¢ distinct | `scenario.ts:116-123` | source-verified | Exposed | PASS |
| Capacities/conditions/resale persisted | `storage-state.ts#StructureState` | source-verified | Settled | PASS |
| Second acquisition cannot mint duplicate/unpriced asset | duplicate guard + invariant | source-verified | Executed | PASS |

**Gates:** all PASS.

**Findings:** none unique (FW-05 book/cash basis carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
