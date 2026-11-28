# Stage 1 — Identity, catalog and acquisition

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / schema | structure status/build tools (`registry/infrastructure.ts`, `registry/machinery.ts`) | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified |
| Reachable | `registry.ts#availableToolsForState:714`; `scenario.ts#buildStartingState` | source-verified |
| Persisted state | `scenario.ts#STRUCTURES:83-99`; `storage-state.ts#StructureState` | source-verified |
| Handler / mutation | construction/acquisition debits cash + owner hours once; unique IDs | source-verified |
| Invariant / ledger / observation | `tick.ts:103`; `ledger.ts:141`; `observe.ts:2377` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Barn 2000 sq_ft/70/2500000¢ distinct | `scenario.ts:84-91` | source-verified | Exposed | PASS |
| Shed 3000 sq_ft/70/2000000¢ distinct | `scenario.ts:92-99` | source-verified | Exposed | PASS |
| Footprints/conditions/resale persisted | `storage-state.ts#StructureState` | source-verified | Settled | PASS |
| Second build cannot mint duplicate/unpriced structure | duplicate guard + invariant | source-verified | Executed | PASS |

**Gates:** all PASS.

**Findings:** none unique (BS-03 book/cash basis carries to stage 10).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
