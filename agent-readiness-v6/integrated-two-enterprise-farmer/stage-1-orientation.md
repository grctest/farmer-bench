# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_field_status`, `get_herd_status` or `get_apiary_quality`, `get_profit_levers`, and `get_observation`: verify both domains, prerequisites, care/work deadlines, and shared capacity before starting.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` | reads registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | no-arg/string reads admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | read path, no required mutation args |
| Handler | observe/livestock/apiary registry invokes | returns field, herd, apiary state |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/types.ts#FarmState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | both domains coexist in one state |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | deadlines and enabling tools published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | combined NAV available |

## Positive path

`activeDomains` reports both domains from a single state; `buildObservation` exposes pending inputs, deadlines, and opportunities for both; `get_profit_levers` lists enabling tools. Field and herd/apiary reads are independent and non-destructive.

## Negative / guard path

A domain absent from state simply produces no entries; observation does not fabricate a partner. No capital or work is committed in orientation.

## Findings

No stage-specific finding.
