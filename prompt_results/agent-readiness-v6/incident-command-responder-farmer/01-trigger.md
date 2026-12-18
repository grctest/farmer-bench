# Stage 1 — Trigger

**Stage verdict: Partially functional.** Incident reports are exposed, reachable and executed both by the public tool and by real catalog hazards, but the agent path admits a hazard-free `open_incident`, and the shared record list is never archived — see F113-02 and F113-03.

Gate table:

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `open_incident` is provider-visible with a generated closed schema exposing `kind`/`incidentKind` |
| Reachable | Pass | Phase `M/A/E`; engine auto-opens incidents from catalog hazards every phase tick |
| Executed | Pass | `openIncident` appends a bounded incident record plus a `NOTICE-<id>` |
| Effective | Pass | The record drives alerts, Night loss accrual, insurance-loss evidence, nuisance and herd-incident signals |
| Observable and recoverable | Pass | `incidentAlerts`, `get_incident_status`, hand-off notice and enabling tool `respond_to_incident` |
| Settled and durable | Pass (opening itself posts no cash) | Bounded append; invariants validate ids/kind/day/actions |
| Repeatable and economical | **Fail** | No hazard required for the agent path (F113-02); 12-record cap never frees (F113-03) |

## Complete trace

| Element | Current-source detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + exact schema | `open_incident`, domain `operations`, action `open_incident`, phase `M/A/E`; no hand-written `inputSchema`, so `registry.ts#TOOL_REGISTRY` builds a generated closed schema (`fallbackInputSchema` → `withRequiredArgs` → `canonicalizeProviderSchema`) whose key set includes `kind` and `incidentKind` (`tools/input-schema-fallbacks.json`). Handler reads `stringArgAny(input, 'kind', 'incidentKind')`. | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (orders 95.1, lines 19–43); `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844–899) | source-verified |
| Registration / availability predicate | Entry has no `placeholder` or `agentSafe:false`, so `isAgentAdmitted`/`providerVisibleTools` expose it; `availableToolsForState` admits it in morning/afternoon/evening with no state prerequisite. | `registry.ts#isAgentAdmitted` (962–964), `#providerVisibleTools` (968–970), `#availableToolsForState` (1054–) | source-verified |
| Handler | Validates `isIncidentKind(kind)`, then `openIncident(state, kind, state.clock, seed)` with **no descriptor and no hazard check**; failures return `UNKNOWN_ID` / engine code. | `tools/registry/emergency-response.ts` lines 29–41; `engine/emergency-response.ts#isIncidentKind` (176–178) | source-verified |
| Engine mutation | Appends an `IncidentState` (`id` `INC-<year>-<day>-<draw>`, `status:'open'`, empty `actions`, `lossPosted:false`) and a high-severity `NOTICE-<id>`; caps retained records at `MAX_INCIDENTS = 12`; returns `remainingActions`, `deadlineDay = day + deadlineDays`, `lossPerDayCents`, `enablingTool:'respond_to_incident'`. | `engine/emergency-response.ts#openIncident` (364–429), `#MAX_INCIDENTS` (161) | source-verified |
| Hazard-driven caller | `createEventSystem` maps catalog `flood`/`fire`/`hail`/`wind`/`derecho`/`replant_squeeze`/`power_outage`/storm-outage ids to playbook kinds and calls `openIncident(..., descriptor)` with real `eventId`, `severity`, `deadlineTick`, deduped by a per-day hand-off notice id. | `engine/events.ts#createEventSystem` (1102–1143) | source-verified |
| Scheduler / Night caller | Trigger itself is tick-time (event system); the resulting record is consumed at Night by `advanceIncidentsNight` (see `04-containment.md`). | `engine/labor-system.ts#runNightDomainPasses` (531), invoked at `isNight` (1173–1175) | source-verified |
| Persisted state + invariants | `extendedSystems.incidents`; `assertIncidentState` enforces array bound ≤ `MAX_INCIDENTS`, unique non-empty ids, known kind, `openedDay` 1–365, actions ≤ `MAX_INCIDENT_ACTIONS`, boolean `lossPosted`. | `engine/state/invariants-extra.ts#assertIncidentState` (2132–2154) | source-verified |
| Observation / alert | `incidentAlerts` filters `open` or `escalated`, reports remaining actions and `deadlineDay = openedDay + deadlineDays`; `get_incident_status` publishes incidents, alerts, `containmentPct`; event system emits `INCIDENT_<KIND>_OPENED`. | `emergency-response.ts#incidentAlerts` (737–763); `registry/emergency-response.ts` (115–135); `events.ts` (1133–1141) | source-verified |
| Ledger / NAV settlement | Opening posts **no** ledger entry. NAV reads `state.finance.cashCents` (`scoring.ts#computeNav`/line 839); only response and loss postings move cash. | `engine/scoring.ts` (839, `#computeNav` 1032) | source-verified |
| Downstream consumers of the record | Non-crop claim loss can be derived from any incident id (`deriveNonCropLossCents`); open `animal_escape` adds a `trespass` nuisance signal; new `barn_fire`/`chemical_spill` incidents add herd-incident severity. | `engine/non-crop-insurance.ts#deriveNonCropLossCents` (626–661); `engine/community.ts#causalComplaintSignals` (1296–1303); `engine/species-husbandry.ts` (1283–1295) | source-verified |

## Evidence matrix

| Material claim | Class | Source |
|---|---|---|
| `open_incident` is provider-visible and expressible with `kind` | source-verified | `registry/emergency-response.ts#emergencyResponseToolEntries`; `tools/registry.ts#isAgentAdmitted`; `tools/input-schema-fallbacks.json` |
| Agent handler performs no hazard/event check | source-verified | `registry/emergency-response.ts` lines 29–41 vs `events.ts#createEventSystem` 1102–1143 |
| Real catalog hazards auto-open incidents with a descriptor | source-verified | `events.ts` 1102–1143 |
| `INC-<year>-<day>-<draw>` id, 12-record cap, opening notice | source-verified | `emergency-response.ts#openIncident` 364–429 |
| Incident record is bounded and invariant-checked | source-verified | `invariants-extra.ts#assertIncidentState` 2132–2154 |
| Published opening NAV for the recorded persona is 35,110,638 cents | committed-artifact | `docs/reference/scripted-year-baseline.json` |
| Opening a self-reported incident succeeds at runtime | **not re-probed** | no dispatcher probe authorized |
| Prior audit said the trigger symbols were dead | historical | prompt §"Current implementation notes" (resolved item; re-confirmed live, not open) |

## Findings touching this stage

- **F113-02 (Medium):** the agent path needs no live hazard; `applyPlaybookAssetEffect` then stamps persistent protection. Exact fix and regression scenarios in `findings-and-fixes.md`.
- **F113-03 (Low):** contained records are never archived, so the 12-record cap eventually blocks even genuine event auto-opens.

Neither finding is a re-report of a resolved item: the *existence of live callers* for the trigger symbols is confirmed; the defect is in the gate and lifecycle semantics.
