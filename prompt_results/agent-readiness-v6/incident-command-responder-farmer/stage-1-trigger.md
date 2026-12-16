# Stage 1 - Trigger

Verdict: **Partially functional**.

Goal: only documented event kinds open incidents; a caller cannot invent one.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `open_incident`, `respond_to_incident`, `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts:23,47,117`) | source-verified |
| Engine | `openIncident` (`src/farmbench/engine/emergency-response.ts:364`) | source-verified |
| Kind validation | `isIncidentKind` / `INCIDENT_PLAYBOOKS[kind]` - an unknown kind returns `UNKNOWN_ID` (`:371-373`) | source-verified |
| Event path | `src/farmbench/engine/events.ts:1123` maps triggered catalog events to incident kinds (flood/fire/hail/wind/derecho/replant/power outage) and passes an `IncidentDescriptor` | source-verified |
| Hazard requirement | **none** - `openIncident`'s `descriptor` is optional and the tool calls it with no event link (`emergency-response.ts` tool at `:37`), so an agent can open any playbook incident on demand | source-verified |
| Cap | `MAX_INCIDENTS` 12 (`:161`), returns `RECORD_CAP_EXCEEDED` | source-verified |
| Persisted state | `IncidentState` on `extendedSystems.incidents` (`:314`), status `open|contained|escalated` | source-verified |
| Notice | `NOTICE-<id>` with `INCIDENT_<KIND>` code | source-verified |

## Gate results

- Exposed: pass - all three tools registered.
- Reachable: pass.
- Executed: pass - a documented kind creates one bounded record.
- Effective: **partial** - the caller can manufacture a hazard that never happened (F113-02), and event-driven creation silently skips whenever the 12-record cap is full, including records that are only `contained` (F113-03).
- Observable: pass - notice + status tool.
- Settled/durable: pass - records persist and are invariant-checked.
- Repeatable: pass within the cap.

Findings: F113-02 (Medium), F113-03 (Low).
