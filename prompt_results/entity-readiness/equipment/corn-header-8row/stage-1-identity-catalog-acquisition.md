# Stage 1 — Identity, catalog and acquisition

**Entity:** `corn_header_8row` · **Verdict: Mostly functional** (CH-04)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified** unless noted.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool + schema | `buy_machine`/`configure_machine`/`get_machinery_status` (`tools/registry/machinery.ts`, `machinery-configure.ts`) | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified |
| Reachable | `registry.ts#availableToolsForState:714`; `scenario.ts#buildStartingState` | source-verified |
| Handler → mutation | `machinery-configure.ts#invoke`; buy debits cash once, unique machine ID | source-verified |
| Scheduler / invariant | `tick.ts#runTick:80`, `#assertStateInvariants` at `:103` | source-verified |
| Persisted state | `equipment.json:802-827`; condition 60 / 700000¢ persisted anchor | source-verified + committed-artifact |
| Observation / ledger | `observe.ts#buildObservation:2377`; `ledger.ts#postLedgerEntry:141`; `scoring.ts#scoreFarmRun:968` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| One unambiguous 6.1 m header | `equipment.ts:177,183-189`; `equipment.json:802-827` | source-verified | Exposed | PASS |
| Three distinct prices (2200000/1155000/49500) | `equipment.json:816-818` | committed-artifact | Effective | PASS |
| 7-day lead dated queue | `equipment.json:825`; `machinery.ts#leadTimeDaysFor` | source-verified | Executed | PASS |
| `corn_early` is a scope entry, not alias expansion | `equipment.json:820`; `machinery.ts:797` | source-verified | Effective | PASS |
| Condition 60 / 700000¢ persisted | `scenario.ts` starting fleet | source-verified | Settled | PASS (CH-04) |

**Gates:** Exposed/Reachable/Executed/Effective/Observable/Settled PASS · Repeatable PARTIAL (CH-04).

**Findings:** CH-04 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
