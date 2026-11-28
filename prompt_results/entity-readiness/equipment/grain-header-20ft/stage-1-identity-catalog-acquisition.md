# Stage 1 — Identity, catalog and acquisition

**Entity:** `grain_header_20ft` · **Verdict: Mostly functional** (GH-04)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool + schema | `buy_machine`, `configure_machine`, `get_machinery_status` (`tools/registry/machinery.ts`, `machinery-configure.ts`); fallback keys in `tools/input-schema-fallbacks.json` | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802`; one name/action/domain per entry | source-verified |
| Reachable | `registry.ts#availableToolsForState:714`; phase/domain gating; opening state `scenario.ts#buildStartingState` | source-verified |
| Handler → mutation | `machinery-configure.ts#invoke` → `machinery.ts#checkMachineConfigure:701`; buy path debits cash and adds uniquely IDed machine | source-verified |
| Scheduler / Night | `tick.ts#runTick:80`; `invariants.ts#assertStateInvariants` at `tick.ts:103` | source-verified |
| Persisted state + invariant | catalog entry `equipment.json:768-800`; condition 60 / 800000¢ anchor persisted; duplicate-ID guard `equipment.ts:183-189` | source-verified + committed-artifact |
| Observation | `observe.ts#buildObservation:2377` + `observe-views.ts` | source-verified |
| Ledger / NAV | `ledger.ts#postLedgerEntry:141`; `scoring.ts#scoreFarmRun:968` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| One unambiguous 6.1 m combine header | `equipment.ts:177,183-189`; `equipment.json:768-800` | source-verified | Exposed | PASS |
| Three distinct price figures (2800000 / 1470000 / 63000) | `equipment.json:782-784` | committed-artifact | Effective | PASS |
| 7-day lead → dated queue | `equipment.json:798`; `machinery.ts#leadTimeDaysFor` | source-verified | Executed | PASS |
| Condition 60 / 800000¢ persisted | `scenario.ts` starting fleet + invariant | source-verified | Settled | PASS (book basis — GH-04) |
| Cash debited once / unique ID | buy handler + `assertStateInvariants` | source-verified | Settled | PASS |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PARTIAL (GH-04).

**Findings:** GH-04 (Medium) — see `findings-and-fixes.md`.

**Scope:** this entity and direct dependencies only; no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
