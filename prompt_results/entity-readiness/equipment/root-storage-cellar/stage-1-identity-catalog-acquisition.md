# Stage 1 — Identity, catalog and acquisition

**Entity:** `ROOT-STORAGE-n` / `ROOT-STORE-n` · **Verdict: Mostly functional** (RC-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / schema | `build_root_storage` (`operations.ts:489`, domain `operations`), `store_root_crop` (`storage.ts:1864`), `configure_root_store` (`:2260`) | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802`; operations at `:171` | source-verified |
| Handler / mutation | build debits cash and owner hours; `nextRootStructureId` (`storage-logistics.ts:138-144`) produces `ROOT-STORAGE-n` | source-verified |
| Persisted state / invariant | `storage-state.ts#StructureState`; `invariants.ts` via `tick.ts:103` | source-verified |
| Observation / ledger | `observe.ts:2377`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Creation produces unique stable ID | `storage-logistics.ts:138-144` | source-verified | Executed | PASS |
| Build and load actions provider-visible | `operations.ts:489`; `storage.ts:1502` | source-verified | Exposed | PARTIAL (RC-01) |
| Build debits cash + hours | build handler + `postLedgerEntry` | source-verified | Settled | PASS |
| Repeated builds cannot mint duplicates | duplicate-ID guard + invariant | source-verified | Settled | PASS |
| Two prefixes not competing aliases | `nextRootStructureId` single generator | source-verified | Exposed | PASS |

**Gates:** Exposed PARTIAL · other gates PASS.

**Findings:** RC-01 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
