# Stage 6 — Observation and alerts (`deer`)

**Verdict: Partially functional** — sightings, confidence, alerts, complaint kind and enabling tools are live and honest on the observation surface, but `get_wildlife_status` still reads hidden pressure on a stale sighting and publishes an exact damage factor (WLD-DEER-01).

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlife.ts#wildlifeObservation`, `#recordWildlifeObservation`, `#observedWildlifePressureStatus`, `#wildlifeObservationConfidencePct`, `#wildlifeAlerts`; tools `scout_wildlife`, `get_wildlife_status` | source-verified | pass |
| Reachable | `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` enforced in `recordWildlifeObservation:788-795`; `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` in `freshWildlifeObservation:541-547` | source-verified | pass |
| Executed | `observe-alerts.ts:3931-3970` publishes `wildlifeObservation` with observed `pressure`, `observationAgeDays`, `confidencePct`, `stale`, `basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool: 'get_wildlife_status'`; `observe-views.ts:5041` fans `wildlifeAlerts` in | source-verified | pass |
| Effective | `wildlife.ts#wildlifeAlerts` names highest species, pressure %, severity and enabling tool (`install_wildlife_control` if no active control, else `scout_wildlife`); `wildlifeCropDamageComplaint` emits a `crop_damage` complaint-kind alert at ≥ 0.55 pressure (`community.ts#COMMUNITY_COMPLAINT_KINDS:123-129`) | source-verified | pass |
| Observable | `wildlifeObservationConfidencePct(age) = round((1 − age/30)×100)`, 100 at age 0, 0 at the stale boundary; stale sightings report `pressure: null` in the observation (`observedWildlifePressureStatus:607-621`) | source-verified | pass |
| Status caveat | `registry/wildlife.ts:204-219` — with a stale sighting, `decisionValues` falls back to seeded hidden `wildlifePressure` and `fieldDamageFactor` is published to 3 dp | source-verified | **partial** — WLD-DEER-01 |
| Settled | Observation/alerts never post money; damage still follows hidden pressure once the seam exists (`wildlife.ts:500-503` comment and `wildlifeFieldFactor`) | source-verified | pass |

## Complete trace

- **Public tool/action & schema:** `scout_wildlife` (order 91.1, `M/A/E`, generated schema with `noiseMultiplier`/`noise_multiplier`) returns per-species noisy `values` and `damageModelActivated`; `get_wildlife_status` (order 91.3, phase `'*'`, readOnly) returns `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `fieldDamageFactor`, `recommendations`, `controls`. `get_observation` (order 0, phase `'*'`) carries the per-field advisory `wildlifeObservation` and the top-level `wildlife` catalogue.
- **Registration & availability predicate:** `registry.ts:155` single spread, duplicate throw `registry.ts:908-917`, provider-visible; `get_wildlife_status` is a read in every phase, `scout_wildlife` only `M/A/E`; `field_work` dry-run wrapping; no opening-state prerequisite.
- **Handler:** `scout_wildlife.invoke` (`registry/wildlife.ts:37-128`) → `wildlifeObservation` → `recordWildlifeObservation` → scouting ledger post; `get_wildlife_status.invoke` (`registry/wildlife.ts:190-283`) → `observedWildlifePressureStatus`, `freshWildlifeObservation`, fallback `wildlifePressure`, `wildlifeTreatmentDecision`.
- **Engine mutation:** only `scout_wildlife` mutates (adds a `WS-*` observation record and posts the fee). Status and observation reads mutate nothing. `recordWildlifeObservation` prunes records older than 30 days before appending (`wildlife.ts:788-792`); an all-zero draw on an unseamed field returns `recorded: false` with no charge (prior WLD-*-08 resolved).
- **Scheduler/Night caller:** alert and observation fan-in runs in `buildObservation` each round; `observe-alerts.ts` reads `state.clock` so age/staleness track day/year rollover via absolute-day math (`(yearIndex − record.yearIndex)×365 + day − record.day`).
- **Persisted state & invariants:** `WildlifeObservationRecord` (`field-state.ts:348-355`); `state/invariants-extra.ts:584-595` caps at 12, validates day and 0..1 values; `uniquePrefixedId('WS', taken)` prevents id reuse.
- **Observation/alert:** as above. `wildlifeCropDamageComplaint` is also consumed by `community.ts:1339-1573` to generate neighbour crop-damage complaints from scouted fields, sharing the same `crop_damage` kind.
- **Ledger/NAV settlement:** none from reads; scouting fee posts only on a recorded nonzero sighting. Observation numbers are explicitly `settlementInput: false` so they cannot be mistaken for NAV inputs.

The honest observation surface satisfies "noise must never publish hidden truth". The leak is confined to the status tool (WLD-DEER-01). No other defect recorded at this stage.
