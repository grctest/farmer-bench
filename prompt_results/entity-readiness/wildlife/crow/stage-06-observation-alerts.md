# Stage 6 — Observation and alerts

**Verdict: Partial.** Bounded noisy sightings, status, alerts and the top-level catalogue are live, but the status tool publishes an exact hidden-pressure-derived damage factor and builds recommendations from hidden pressure when a sighting is stale; plus the 261–299 disclosure defect.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| `wildlifeObservation` is noisy, bounded and never publishes hidden truth | source-verified | `wildlife.ts#wildlifeObservation` lines 232–269 (noise clamp 0.5–2, output clamp 0..1, all-zero stays zero) | Pass at helper level |
| Max age 30 / 12 per field enforced | source-verified | `#recordWildlifeObservation` lines 788–795; `#freshWildlifeObservation` lines 533–548 | Pass |
| `wildlifeAlerts` discloses species, pressure, active controls and next enabling tool | source-verified | `wildlife.ts#wildlifeAlerts` lines 829–880 (`enablingTool` = `install_wildlife_control` or `scout_wildlife`; includes species id, pressure %) | Pass |
| Alerts are surfaced in observation with advisory basis | source-verified | `observe-views.ts` lines 5041–5045 (`basis:'advisory-projection'`, `settlementInput:false`) | Pass |
| `buildObservation` publishes the control catalogue so a text-only agent can discover ids/costs/targets/efficacy | source-verified | `observe.ts#buildObservation` lines 629–656, 714, 4610–4618 | Pass |
| Field observation publishes noisy pressure with age, confidence, stale flag | source-verified | `observe-alerts.ts` lines 3959–3968 using `observedWildlifePressureStatus`; type at `observe.ts` lines 1203–1217 | Pass |
| Status reports null pressure on stale sighting | source-verified | `observedWildlifePressureStatus` lines 595–622 (`pressure = null` when no fresh record) | Pass for `observedPressure` only |
| Status installs exact hidden-pressure factor and stale hidden-pressure recommendations | source-verified | `tools/registry/wildlife.ts#get_wildlife_status` lines 204–219 (`decisionValues` fallback; `fieldDamageFactor: wildlifeFieldFactor(field, clock, seed)`) | **Defect CRW-01/02** |
| Crop-damage complaint kind is registered and live at Night | source-verified | `community.ts#COMMUNITY_COMPLAINT_KINDS` line 129; `#wildlifeCropDamageNightSignals` lines 1334–1360; `wildlifeCropDamageComplaint` lines 625–638 | Pass |
| Sunflower bird-exposure readout equals lot `birdDamagePct` | source-verified | `observe-alerts.ts` lines 3940–3957 mirrors `crop-completion-harvest.ts` lines 1243–1254 | Pass for parity; decoupled from seeded pressure (CRW-04) |

## Complete trace

- **Public tools/actions:** `scout_wildlife` (write), `get_wildlife_status` (read), `get_observation`/`get_field_status` (catalogue and per-field advisory projection).
- **Exact schema:** `get_wildlife_status` generated read schema with `fieldId`/`field_id`; `scout_wildlife` as stage 2. `buildObservation` wildlife block is not a tool argument but an observation field.
- **Registration and availability predicate:** status phase `'*'`, scout M/A/E, single registrations, provider-visible.
- **Handler:** tool lines 190–283 build the status payload; `observe-alerts.ts` builds the per-field projection; `observe.ts` builds the top-level catalogue.
- **Engine mutation:** observation records only; status is read-only (`readOnly:true`, line 187).
- **Scheduler/Night caller:** `community.ts#wildlifeCropDamageNightSignals` converts fresh observed pressure ≥ 0.55 into a bounded `crop_damage` complaint at Night; `observe-views.ts` folds `wildlifeAlerts` into the observation alert list.
- **Persisted state and invariants:** `WildlifeObservationRecord[]` capped 12 and 30-day freshness; alerts are derived, never persisted; enabling-tool references validated via `validateRegisteredToolReference` / `noticeEnablingTool`.
- **Observation/alert:** as matrix; `get_wildlife_status` also returns `activationNotice` when the seam exists (lines 220–225).
- **Ledger/NAV settlement:** no settlement from reads; scouting fee is the only cash movement (stage 2).
- **Exact source symbol:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status`, `src/farmbench/engine/wildlife.ts#wildlifeObservation`, `#recordWildlifeObservation`, `#freshWildlifeObservation`, `#observedWildlifePressureStatus`, `#wildlifeAlerts`, `#wildlifeObservationConfidencePct`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts` (field projection + bird risk alert).

## Findings

- **CRW-02 (Medium)** — exact `fieldDamageFactor` leak. **CRW-03 (Medium)** — 261–299 pressure is observable but non-damaging. **CRW-06 (Low)** — zero-pressure scout on a seamed field charges without a season disclosure. See `findings-and-fixes.md`.
