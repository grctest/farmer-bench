# Findings and fixes — incident-command responder farmer (v6 re-audit)

Severity counts: **0 Critical · 0 High · 2 Medium · 2 Low**. All four were re-derived from current source. None is a re-report of a resolved item; the resolved items are listed at the end.

Every fix names an exact current file and symbol. Each finding carries one positive regression (fixed behaviour must occur) and one negative regression (the failure mode must never occur). No source file was modified during this audit.

---

## F113-01 — Medium — Responding to an escalated incident resets it to `open`

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/emergency-response.ts#respondToIncident`, line 500.

**Current behaviour:** `const updated: IncidentState = { ...incident, actions, status: contained ? 'contained' : 'open', ... }`. `late` is computed from the incoming status at line 459 (`incident.status === 'escalated'`) and drives the `INCIDENT_LATE_COST_MULTIPLIER = 1.5` surcharge at lines 473–477. After the first post-escalation action on an incident that is not yet fully contained, the stored status becomes `open`, so:
- subsequent actions are charged the base cost instead of the late surcharge;
- `get_incident_status` / `disaster-recovery-view.ts` show `open` although a loss was already posted at Night;
- the `escalated` state that `advanceIncidentsNight` and `incidentAlerts` treat as a live state vanishes from the record.

This breaks the "pay once and avoid compounding losses" economics: escalation is meant to be a durable state with a late-action penalty, but a partial response erases it after one surcharged action.

**Exact fix:** in `src/farmbench/engine/emergency-response.ts#respondToIncident`, replace
`status: contained ? 'contained' : 'open',`
with
`status: contained ? 'contained' : incident.status === 'escalated' ? 'escalated' : 'open',`
and add the same status-preserving assertion in `updateIncidentStatus` if that helper is introduced. Leave `respondedByTick` and the once-key logic unchanged.

- **Positive regression:** open a 3-action incident, let Night escalate it, perform one action → status remains `escalated`, that action charged at `round(cost×1.5)`; perform a second action → still `escalated`, still charged at `round(cost×1.5)`; perform the last action → status `contained`.
- **Negative regression:** a *fresh* `open` incident partially responded stays `open` and is charged base cost (the fix must not make every partial response escalated); a fully contained incident never reverts to `open`/`escalated` on a later identical call, and the once-key prevents a second charge.

---

## F113-02 — Medium — `open_incident` needs no hazard and playbook actions stamp persistent protection

**Evidence class:** source-verified.

**Where:**
- `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (open handler, lines 29–41) — calls `openIncident(state, kind, state.clock, seed)` with no descriptor and no hazard check.
- `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` (lines 190–287) — stamps `floodSafe:true` on **all** machines (257–267), `floodProtected:true` on **all** structures (268–276), `coldStore:true` on **all** structures (277–285) with no asset ids and no `floodProtectedThroughDay`/`floodProtectedYearIndex`.
- Contrast: `src/farmbench/engine/events.ts#createEventSystem` (1102–1143) supplies a real `eventId`/`severity`/`deadlineTick` descriptor for auto-opened incidents; `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` (1663–1735) is the documented id-validated, day-bounded protection authority; `applyFloodAssetExposure` (1740–1950) consumes protection only when a real active flood event and an open flood incident coexist (`events.ts` 1203–1223).

**Why it matters:** an agent can self-report any of the eight incidents at any time in `M/A/E`, without a corresponding catalog hazard, and immediately purchase whole-farm, open-ended protection for a one-time action cost (e.g. flood: `move_machinery` 3,500c + `sandbag` 2,500c). The same self-opened incident is a valid reference for `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` (626–661), whose notice window is derived only from the incident's opened day (`tools/registry/insurance.ts#nonCropObservedLoss`, 129–168), so it can anchor a real cash claim when a non-crop policy is active. Self-opened `animal_escape`/`barn_fire` records also feed nuisance and herd-incident signals. The protection flags lack the expiry/id fields that the rest of the infrastructure domain uses, so they survive outside a real flood window.

**Exact fix:**
1. In `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`, gate `open_incident` on a live matching hazard: map `kind` to catalog event ids using the same table as `events.ts#createEventSystem` (1103–1117) and require `state.events.some(e => mappedIds.includes(e.eventId) && e.startTick <= state.clock.ticks && state.clock.ticks < e.expiresAtTick)` via `engine/events.ts#isEventActive` (457–468); otherwise return `PRECONDITION_FAILED` with a `reason` and an `enablingTool` that names the arming path (`arm_disaster_campaign`), and mutate neither state nor notices.
2. In `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`, replace the raw `floodSafe`/`floodProtected`/`coldStore` writes for `flood`/`power_outage` with a call to `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood(state, explicitAssetIds, throughDay)`, where `explicitAssetIds` come from a caller-supplied, state-validated asset list and `throughDay = incident.openedDay + profile.deadlineDays`; keep `coldStore` only as a read-only projection rather than a stamped immunity. Pass the incident descriptor through `respondToIncident` so the handler can verify the incident was hazard-opened before applying protection (auto-opened incidents already carry `eventId`; agent-opened ones would now be impossible without a hazard).
3. Update `IncidentResult.data` / `get_incident_status` to echo the bounded protection ids and `throughDay` rather than `floodSafe:true` / `floodProtected:true` scalars (lines 353–354, 564–569).

- **Positive regression:** with a real active `flood` event, `open_incident flood` succeeds, `move_machinery`/`sandbag` stamp only explicitly named, state-owned assets with a `floodProtectedThroughDay` equal to the incident deadline day, and the next real flood exposure consumes (clears) those flags exactly once.
- **Negative regression:** with no active matching hazard, `open_incident flood` returns `PRECONDITION_FAILED`, adds no incident and no notice, stamps no protection flags, and `file_non_crop_claim` with that incident id returns `NO_LOSS_RECORD`; a previously stamped flag cannot survive past its `throughDay` or be applied to assets the caller did not name.

---

## F113-03 — Low — Contained incidents are never archived

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/emergency-response.ts` — append-only writes at lines 410 (`openIncident`), 546 (`respondToIncident`) and 732 (`advanceIncidentsNight`); `MAX_INCIDENTS = 12` (line 161) enforced at 374–376; readers at 746 (`incidentAlerts`) and 767–772 (`incidentContainmentRate`). No `.filter`/archive write removes contained incidents (source search found none). `src/farmbench/engine/state/invariants-extra.ts#assertIncidentState` validates only the active array.

**Why it matters:** contained records occupy the 12-slot cap permanently, so after twelve incidents `openIncident` returns `RECORD_CAP_EXCEEDED` — including the genuine event auto-open at `events.ts#createEventSystem` line 1123 — and a real hazard can no longer open an incident. `incidentContainmentRate` divides by all retained records, so early contained incidents keep the published `containmentPct`/`containmentRatePct` high regardless of current state.

**Exact fix:**
1. Add a bounded `extendedSystems.incidentArchive` seam (cap `MAX_INCIDENTS`, newest-first) in `src/farmbench/engine/emergency-response.ts` and prune `status === 'contained'` records from the active array inside `advanceIncidentsNight` once `lossCount === 0` and all playbook actions are recorded, keeping `lossDeadlineKeys` in the archived copy.
2. Change `incidentContainmentRate` to compute over active records only (and expose a separate `lifetimeContainmentRatePct` from the archive if a lifetime figure is wanted); update `disaster-recovery-view.ts#response` and `get_incident_status` accordingly.
3. Extend `assertIncidentState` to validate the archive's bound, ids and kind, and keep id generation (`INC-<year>-<day>-<draw>`) unique across active + archive.

- **Positive regression:** after an incident is fully contained and one Night passes, it is absent from the active list, a new `open_incident` succeeds at the cap, and `containmentPct` reflects only active incidents.
- **Negative regression:** an `open` or `escalated` incident is never archived while overdue, its loss once-keys remain deduplicated after archival, the archive never exceeds its cap, and no archived id can be reused to bypass once-key settlement.

---

## F113-04 — Low — Response deadline drifts with the response day

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/emergency-response.ts#respondToIncident`, result `deadlineDay = clock.day + profile.deadlineDays` (line 553), versus `openIncident` (line 417, opening day), `incidentAlerts` (line 760, `incident.openedDay + profile.deadlineDays`) and `disaster-recovery-view.ts` line 254 (opened day).

**Why it matters:** an agent that responds on a later day is told a later deadline, understating urgency; the response result disagrees with `get_incident_status`, the incident alert and the disaster-recovery view for the same incident.

**Exact fix:** in `src/farmbench/engine/emergency-response.ts#respondToIncident`, derive the disclosed deadline from the persisted opening, not the current day:
`deadlineDay: incident.openedDay + profile.deadlineDays,`
and add an absolute-day field `deadlineAbsoluteDay: incident.openedYearIndex*365 + incident.openedDay + profile.deadlineDays` so cross-year openings remain unambiguous. Use the same expression as `#incidentAlerts` and add a shared `incidentDeadlineDay(incident, kind)` helper so the three sites cannot diverge again.

- **Positive regression:** respond on opening day + 1 → `deadlineDay` in the response equals the `deadlineDay` from `open_incident`, `get_incident_status`, `incidentAlerts` and the disaster-recovery view.
- **Negative regression:** an incident opened on day 364 with a 2-day deadline reports the deadline in the correct year via `deadlineAbsoluteDay`, and no response call changes the disclosed deadline of an already-open incident.

---

## Resolved since prior audit (do not re-report as open)

Re-confirmed live in current source; these were the prompt's resolved items and the historical "no prior folder existed" note. Each check is **source-verified**:

| Item | Current live caller / disclosure | Status |
|---|---|---|
| `engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | `openIncident`, `respondToIncident`, `incidentAlerts`, `advanceIncidentsNight`, `engine/non-crop-insurance.ts#deriveNonCropLossCents` | Resolved — live |
| `#respondToIncident` | `tools/registry/emergency-response.ts#emergencyResponseToolEntries` (95.2) | Resolved — live |
| `#incidentContainmentRate` | `get_incident_status` (registry 130) and `engine/disaster-recovery-view.ts` 276 | Resolved — live |
| `tools/registry/emergency-response.ts#emergencyResponseToolEntries` | registered in `tools/registry.ts#TOOL_REGISTRY` (line 182), admitted by `isAgentAdmitted`/`providerVisibleTools` | Resolved — live |
| `engine/events.ts#scoreEventResponse` | `registry/emergency-response.ts` line 92; advisory-only disclosed via `responseBasis:'ADVISORY_ONLY'` (106–108) and `disaster-recovery-view.ts` `advisory:true, gradePublished:false` | Resolved — live and honestly advisory |

The still-open items were checked at their **current symbol owners** (`emergency-response.ts#respondToIncident`, `#applyPlaybookAssetEffect`, `tools/registry/emergency-response.ts#emergencyResponseToolEntries`, `advanceIncidentsNight`/`incidentContainmentRate`) and are reported above with current-source anchors.
