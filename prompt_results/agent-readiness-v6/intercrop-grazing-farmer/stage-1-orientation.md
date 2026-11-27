# Stage 1: Orientation — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_intercrop_status`, `get_field_status` and `get_herd_status` reading companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, feed reserves and field nutrients.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry / phase / read-only | `get_intercrop_status`: one `field_work` entry, order 154, phase `*`, `readOnly: true` | source-verified |
| Schema and aliases | `stringArgAny(input,'fieldId','field_id')` on mutations; status takes no args | source-verified |
| Availability predicate | No `available`/`prerequisite`; `providerVisibleTools` includes it (no placeholder) | source-verified |
| Dispatcher | `availableToolsForState` → `normalizeToolArgKeys` → `validateToolArgs` → `invokeToolCore` | source-verified |
| Handler projection | Fields filtered on `field.intercrop !== undefined`; returns age, last-graze rest days, parasite load, `terminationEligible`, `qualityFactor`, `minimumTerminationAgeDays` | source-verified |
| Engine truth | `coverTerminationReady` and `intercropFactor` implement the readiness/factor fields | source-verified |
| Observation/alert | `intercropAlerts(state).length` published as a bare count; each alert message has no `requires`/enabling tool | source-verified |
| Herd/field reads | `get_herd_status` publishes feed reserve/head; field status publishes soil/forage | source-verified |
| Ledger/NAV | Read-only; no posting | source-verified |

## Positive path

A field with a companion returns identity, age, forage, rest and termination eligibility computed from the same helpers that gate mutation; the agent can see what to do next by comparing age to `minimumTerminationAgeDays`.

## Negative / guard path

A field with no companion is silently omitted; a standing companion yields only a low-severity "still standing" alert with no `graze_cover_crop`/`terminate_intercrop` hint (**M-60-1**). The herd prerequisite for grazing is enforced on the mutation, not the read.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 154, `get_intercrop_status`)
- src/farmbench/engine/intercropping.ts#intercropAlerts#coverTerminationReady#intercropFactor
- src/farmbench/tools/registry.ts#availableToolsForState#providerVisibleTools#exportToolSchemas
- src/farmbench/runner/dispatcher.ts#invokeToolCore
- src/farmbench/engine/observe-alerts.ts#noticeEnablingTool

## Evidence labels

**source-verified** for all rows; **historical** for the prior v6 lead. No **runtime-probed** claim.

## Stage-specific findings

- **M-60-1 (Medium):** alerts do not name the enabling tool and the status tool reduces them to a count.
