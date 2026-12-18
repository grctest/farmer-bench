# Stage 2 — Playbook

**Stage verdict: Functional for definition and settlement; one caveat handed to F113-02.** `INCIDENT_PLAYBOOKS` defines eight distinct, costed, deadline-bound playbooks and all entries are live. The stage's asset-effect helper is live too, but its protection stamping is persistent and hazard-free (tracked under F113-02).

Gate table:

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All eight kinds are accepted by `open_incident` / described in its provider text |
| Reachable | Pass | Kinds are advertised by description and enumerated by `isIncidentKind` |
| Executed | Pass | Each action id is resolved against the kind's `actions` table in `respondToIncident` |
| Effective | Pass | Action costs post to `repairs`/`cash`; asset effects mutate inventory, machinery and structures |
| Observable and recoverable | Pass | `remainingPlaybookActions` and `lossPerDayCents` returned on every response; `incidentAlerts` repeats them |
| Settled and durable | Pass | `incidentResponseOnceKey` + `postOnceKeyedLedgerEntry` charge once; records bounded by `MAX_INCIDENT_ACTIONS` |
| Repeatable and economical | Pass (cost) / caveat (protection) | Costs are distinct and once-only; protection stamps are not bounded (F113-02) |

## Published playbooks (source-verified)

| Kind | Loss/day (cents) | Deadline (days) | Actions (id : cost cents) |
|---|---|---|---|
| `barn_fire` | 45,000 | 1 | `evacuate`:4000, `call_fire_service`:2000, `isolate_power`:1500 |
| `flood` | 22,000 | 2 | `move_machinery`:3500, `sandbag`:2500, `pump`:3000 |
| `animal_escape` | 8,000 | 1 | `check_fence`:1200, `recover`:2200 |
| `chemical_spill` | 18,000 | 1 | `contain`:2800, `notify`:600, `clean_up`:3600 |
| `power_outage` | 12,000 | 1 | `start_generator`:1800, `check_cold_chain`:1400 |
| `hail` | 16,000 | 1 | `scout_stand`:900, `file_claim`:1200, `prepare_replant`:1500 |
| `wind` | 14,000 | 1 | `scout_stand`:900, `secure_structures`:1600, `file_claim`:1200 |
| `replant_squeeze` | 10,000 | 3 | `get_replant_advice`:600, `order_seed`:2200, `replant_field`:3200 |

## Complete trace

| Element | Current-source detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + schema | Playbook kinds are strings accepted by `open_incident` (generated schema key `kind`); action ids are strings accepted by `respond_to_incident`'s closed schema `{incidentId, incident_id, action}` with `additionalProperties:false`. | `registry/emergency-response.ts#emergencyResponseToolEntries` (19–136) | source-verified |
| Registration / availability | `operations` domain entries at orders 95.1/95.2/95.3, phase `M/A/E` except status tool `'*'`; admitted by `isAgentAdmitted`. | `registry/emergency-response.ts`; `registry.ts#isAgentAdmitted` | source-verified |
| Handler | `respond_to_incident` resolves `action` with `profile.actions.find(...)`; unknown action → `VALIDATION_ERROR`; late incidents use `INCIDENT_LATE_COST_MULTIPLIER = 1.5`. | `registry/emergency-response.ts` (70–111); `emergency-response.ts#respondToIncident` (443–572) | source-verified |
| Engine mutation | `applyPlaybookAssetEffect` mints a replant seed lot (`REPLANT_SEED_UNITS = 100`), resets a failed stand with `REPLANT_YIELD_FACTOR = 0.85`, or stamps `floodSafe`/`floodProtected`/`coldStore` flags. | `emergency-response.ts#applyPlaybookAssetEffect` (190–287), constants (166–170) | source-verified |
| Scheduler / Night caller | The asset effects are applied synchronously inside the response handler; their consumption is at Night via `applyFloodAssetExposure` when an active flood event and an open flood incident coexist. | `events.ts#createEventSystem` (1203–1223); `infrastructure-assets.ts#applyFloodAssetExposure` (1740–1950) | source-verified |
| Persisted state + invariants | Incident `actions[]` records `{action, yearIndex, day, costCents}`; `MAX_INCIDENT_ACTIONS = 8`; `assertIncidentState` bounds the list. Protection flags are untyped optional fields on machine/structure declarations. | `emergency-response.ts#IncidentActionRecord` (300–306); `invariants-extra.ts#assertIncidentState`; `emergency-response.ts` module augmentations (24–37) | source-verified |
| Observation / alert | `remainingActions` from `remainingPlaybookActions`; `get_incident_status` and `incidentAlerts` republish `remainingActions`, `deadlineDay`, `lossPerDayCents`. | `emergency-response.ts#remainingPlaybookActions` (289–298), `#incidentAlerts` (737–763) | source-verified |
| Ledger / NAV settlement | Each action posts a balanced `repairs` debit and `cash` credit under `incidentResponseOnceKey`; cash is refreshed with `accountBalanceCents`; `computeNav` reads cash. | `emergency-response.ts#respondToIncident` (469–543); `ledger.ts#postOnceKeyedLedgerEntry` (283), `#accountBalanceCents` (418); `scoring.ts` (839) | source-verified |
| Bounded protection counterpart | `protectAssetsFromFlood` stamps the same flags **with ids and a day/year horizon** and is explicitly documented as bounded mitigation, not permanent immunity. | `infrastructure-assets.ts#protectAssetsFromFlood` (1663–1735) | source-verified |

## Evidence matrix

| Material claim | Class | Source |
|---|---|---|
| Eight distinct playbooks with published costs/deadlines/actions | source-verified | `emergency-response.ts#INCIDENT_PLAYBOOKS` (40–155) |
| Playbook definitions have live callers (open, respond, alerts, Night loss, non-crop claim) | source-verified | `emergency-response.ts`, `events.ts`, `non-crop-insurance.ts#deriveNonCropLossCents` |
| Each action settles once through a persisted ledger once-key | source-verified | `respondToIncident` 469–523, `ledger.ts#hasLedgerOnceKey` 270 |
| Response cost reaches cash and therefore NAV | source-verified | `respondToIncident` 538–543; `scoring.ts` 839 |
| Playbook asset effects stamp flags without ids or expiry | source-verified | `applyPlaybookAssetEffect` 257–285 |
| The intended bounded protection contract uses `floodProtectedThroughDay`/`YearIndex` | source-verified | `infrastructure-assets.ts#protectAssetsFromFlood` 1663–1735 |
| Costs actual-charge once at runtime | **not re-probed** | no dispatcher probe authorized |
| Prior audit said playbooks were dead | historical | prompt resolved-item note; re-confirmed live |

## Findings touching this stage

- **F113-02 (Medium):** `applyPlaybookAssetEffect` grants unlimited-duration, whole-farm protection from a self-reported incident, bypassing the id-validated, day-bounded `protectAssetsFromFlood` contract. Exact fix and paired regression scenarios are in `findings-and-fixes.md`.

No finding is raised against the playbook table itself: the costs, deadlines, distinct actions and once-key settlement are all live and honestly documented.
