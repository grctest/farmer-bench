# Stage 3 — Loss (documented peril on a real asset)

**Question.** Does a documented peril damage a real asset recorded in state, and can
that damage be resolved into one non-crop loss evidence record from state rather than
a caller amount?

**Answer. Partial.** Fire and breakdown events damage real machines and structures in
state (`events.ts:1034-1062`) and auto-open incidents (`:1102-1140`); the incident
record carries the day used by the notice clock. But the event-backed branch of
`deriveNonCropLossCents` matches only `candidate.targetMachineId === policy.policyId`,
so an insured **building** (a `structures` id) can never produce an event-backed loss
(NCAI-05). The incident fallback works for any asset but is **not bound to the
insured asset and ignores containment/status** (NCAI-06). **Stage partial.**

## Gate classification

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | PASS | `arm_disaster_campaign` / catalog events and `open_incident` / `get_incident_status` are provider-visible. **source-verified**. |
| Reachable | PARTIAL | Machinery: fire/breakdown events set `targetMachineId`; structures: fire applies condition damage but the event never carries a structure id. **source-verified** (NCAI-05). |
| Executed | PASS | `applyMachineFireDamage`, `withRecomputedResale(machine,0)`, `applyStructureConditionWrite` mutate state; an `INC-*` incident is opened with `openedYearIndex/openedDay`. **source-verified**. |
| Effective | PARTIAL | `deriveNonCropLossCents` incident branch computes `lossPerDayCents * elapsedDays` capped by asset value and sum insured, but ignores `incident.status`, `lossPosted` and containment. **source-verified** (NCAI-06). |
| Observable & recoverable | PASS | `NOTICE-EVENT_*`, `NOTICE-INCIDENT_*_OPENED`, `get_incident_status` exposes incident ids and playbook state. **source-verified**. |
| Settled & durable | N/A | The loss itself is not a claim posting; incident mitigation costs settle separately at Night. |
| Repeatable & economical | N/A | Loss derivation is pure; repeatability is tested at the claim stage. |

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Event trigger and record | `engine/events.ts#createEventSystem:755-871`; `EventState.id`, `eventId`, `startTick`, `expiresAtTick`, `severity`, `targetMachineId` at `:833-870` | source-verified |
| Fire/breakdown target a machine | `events.ts:762`, `:864-869` (`targetMachineId` only for `breakdown` and `fire`) | source-verified |
| Structure fire damages a real structure | `events.ts:990-1002` (`burnedStructures` keyed by `structure.id`, −25 condition) and `:1054-1062` (`applyStructureConditionWrite`); no `targetMachineId` set for structures | source-verified (NCAI-05) |
| Machine damage | `events.ts:1034-1052` (`withRecomputedResale(machine,0,…)` for breakdown; `applyMachineFireDamage` guarded by `lastFireEventId`) | source-verified |
| Incident auto-open | `events.ts:1102-1140` → `engine/emergency-response.ts#openIncident:364-429`; `IncidentState` at `:309-325` (`id`, `kind`, `openedYearIndex`, `openedDay`, `eventId`, `status`) | source-verified |
| Playbook loss rate | `engine/emergency-response.ts#INCIDENT_PLAYBOOKS:40-43` (`barn_fire.lossPerDayCents = 45_000`) | source-verified |
| State-derived loss resolution | `engine/non-crop-insurance.ts#deriveNonCropLossCents:626-694`; `#resolveNonCropLoss:697-726` (hint ≤ state-derived evidence; `NO_LOSS_RECORD`, `VALIDATION_ERROR`, `INVALID_AMOUNT`) | source-verified |
| Event branch is machine-only | `non-crop-insurance.ts:662-685` — event match requires `candidate.targetMachineId === policy.policyId` | source-verified (NCAI-05) |
| Incident branch ignores containment/status | `non-crop-insurance.ts:636-660` uses `playbook.lossPerDayCents * max(1, elapsedDays)`; compare `emergency-response.ts:687-689` where real incident settlement uses `lossPerDayCents * (1 - containment * 0.75) * compoundFactor` | source-verified (NCAI-06; historical lead F16-06) |
| Incident is not asset-bound | `IncidentState` (`emergency-response.ts:309-325`) has no asset id; `deriveNonCropLossCents:637-640` finds an incident by caller `incidentId` only | source-verified (NCAI-06) |
| Asset book value authority | `non-crop-insurance.ts#insuredAssetValueCents:570-591` (`fullConditionValueCents ?? resaleValueCents` for machines; `resaleValueCents` for structures) | source-verified |

## Complete trace

| Element | Current reality |
| --- | --- |
| **Public tool / action** | `arm_disaster_campaign` (`tools/registry/events.ts:243-288`), `open_incident` / `respond_to_incident` / `get_incident_status` (`tools/registry/emergency-response.ts:28,47,117`). No "report asset loss" tool: loss evidence is resolved from persisted incident/event ids via `get_non_crop_insurance` / `claim_non_crop_loss` (stage 4). |
| **Exact schema** | Incident/event ids are accepted by the claim and read tools (`incident_id`, `eventId`, `event` in their exported properties); `get_incident_status` returns incidents with ids (read-only). |
| **Registration / availability predicate** | All registered, agent-admitted, phase-appropriate; catalog events are probability-authoritative (`lat.md/events-markets.md:35`). |
| **Handler** | `events.ts#createEventSystem.run` mutates machines/structures and opens incidents; `emergency-response.ts#openIncident` records the incident. |
| **Engine mutation** | Machine condition/resale/ downtime, structure condition, `state.events[]`, `extendedSystems.incidents[]`, notices. |
| **Scheduler / Night caller** | Event system runs each completed phase tick (`events.ts:755-758`); incident loss posting uses Night `advanceIncidentsNight` (`emergency-response.ts:687-689`) with containment. |
| **Persisted state / invariants** | `events[]`, `extendedSystems.incidents[]` (bounded by `MAX_INCIDENTS`, `emergency-response.ts:374`). Incident fields are optionally augmented; no non-crop invariant cross-checks loss evidence. |
| **Observation / alert** | `NOTICE-<event.id>` with `enablingTool: 'respond_to_incident'` for fire (`events.ts:1063-1075`); `INCIDENT_BARN_FIRE_OPENED` handoff notice (`events.ts:1119-1140`); `get_incident_status` exposes ids. |
| **Ledger / NAV settlement** | Incident mitigation posts real costs at Night with containment; **the insurance loss derivation ignores those containment-adjusted amounts** (NCAI-06), so an indemnity can exceed the net loss. |
| **Exact source symbol** | `src/farmbench/engine/events.ts#createEventSystem`, `#burnedStructures`, `#applyMachineFireDamage` call; `src/farmbench/engine/emergency-response.ts#openIncident`, `#INCIDENT_PLAYBOOKS`; `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`. |
| **Evidence class** | source-verified (no dispatcher probe, no seed-specific claim about event firing). |

## Findings raised here

- **NCAI-05 (High)** — buildings cannot produce event-backed loss evidence; the event path is machine-only.
- **NCAI-06 (High)** — incident losses are asset-unbound and containment-blind, enabling unrelated-peril and over-indemnity claims (historical lead `F16-06` from `risk-first-insurance-farmer`).

See [findings-and-fixes.md](findings-and-fixes.md).
