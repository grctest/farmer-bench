# Stage 1 — Identity, catalog and acquisition

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified** unless noted.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / schema | `storageToolEntries` (`registry/storage.ts:1502`); structure reads in `tools/registry/machinery.ts` | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified |
| Reachable | `registry.ts#availableToolsForState:714`; opening `scenario.ts#buildStartingState` | source-verified |
| Handler / mutation | storage acquisition/build handlers debit cash once; unique ID; `scenario.ts#STRUCTURES:83-132` | source-verified |
| Persisted state / invariant | `storage-state.ts#StructureState`; `invariants.ts` via `tick.ts:103` | source-verified |
| Observation / ledger | `observe.ts#buildObservation:2377`; `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| One hopper bin at 1000 bu / 70 / 800000¢ | `scenario.ts:101-107` | source-verified | Exposed | PASS |
| `grain_bin` and `silo` distinct assets, due 160/210 | `scenario.ts:141-147` | source-verified | Exposed | PASS |
| Capacity/condition/resale persisted | `storage-state.ts#StructureState` | source-verified | Settled | PASS |
| No duplicate-ID mint on second acquisition | duplicate guard + invariant | source-verified | Executed | PASS |

**Gates:** all PASS.

**Findings:** none unique (GB-03 book/cash basis carries to stage 10).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
