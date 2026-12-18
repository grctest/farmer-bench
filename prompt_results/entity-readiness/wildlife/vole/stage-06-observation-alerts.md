# Stage 6 — Observation, status and alerts

Verdict: **partially functional** (source-verified). Caps, freshness, noisy sightings
and enabling tools are correct; the status read leaks exact hidden-derived numbers and
uses hidden pressure on a stale sighting (WLD-VOL-01, Medium).

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| Noisy observation, 30-day freshness, 12-record cap | `wildlife.ts#wildlifeObservation` (232–269), `#freshWildlifeObservation` (533–548), `#recordWildlifeObservation` filter/cap (788–795), `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` | source-verified | Pass |
| Stale sighting reports null pressure with age and confidence | `wildlife.ts#observedWildlifePressureStatus` (586–622) and `#wildlifeObservationConfidencePct` (571–578): `pressure:null` when no fresh record, `stale:true`, `confidencePct:0` at the stale boundary | source-verified | Pass |
| Field observation is an explicitly labelled advisory projection | `observe.ts#FieldObservation.wildlifeObservation` (1203–1216): `basis:'advisory-projection'`, `settlementInput:false`, `stale` flag, `confidencePct`; `observe.ts` lines 4610–4618 validate enabling tool | source-verified | Pass |
| Species, pressure and next enabling tool are disclosed in alerts | `wildlife.ts#wildlifeAlerts` (828–880): species from sorted observation entries (851–853), `enablingTool` = `install_wildlife_control` when no active control else `scout_wildlife` (854–859), message with pressure % (863) | source-verified | Pass |
| Crop-damage complaint uses a registered kind | `wildlife.ts#wildlifeCropDamageComplaint` (625–638) returns `kind:'crop_damage'` at pressure ≥ 0.55; `COMMUNITY_COMPLAINT_KINDS` includes `crop_damage` per design doc | committed-artifact / source-verified | Pass |
| Control catalogue and threshold published top-level | `observe.ts` lines 629–655 and 714; per-species `economicThreshold` (650) | source-verified | Pass |
| Status read exposes only noisy values when fresh | `registry/wildlife.ts#get_wildlife_status` lines 199–218 (`observedPressure` from `observedWildlifePressureStatus`, `lastObservation` from `freshWildlifeObservation`) | source-verified | Pass |
| Status read falls back to hidden pressure on stale sighting and publishes exact `fieldDamageFactor` | lines 204–208: `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))`; line 219: `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` — unlabelled, full-precision, hidden-derived | source-verified | **Finding WLD-VOL-01 (Medium)** |

## Complete trace

- **Public tool/action and exact schema:** `get_wildlife_status` (order 91.3,
  domain `field_work`, phase `'*'`, `readOnly:true`) takes `fieldId`/`field_id`.
  `scout_wildlife` (91.1, `M/A/E`) is the write side.
- **Registration and availability predicate:** both single entries in
  `wildlifeToolEntries`, spread into `TOOL_REGISTRY`; `readOnly` admits the status
  tool in the reflection window; no `available` gate.
- **Handler:** `registry/wildlife.ts#get_wildlife_status.invoke` (190–283);
  `wildlife.ts#observedWildlifePressureStatus`, `#freshWildlifeObservation`,
  `#wildlifeAlerts`.
- **Engine mutation:** none (read-only status); scouting writes the bounded record.
- **Scheduler/Night caller:** alerts are assembled into `buildObservation` per round;
  no Night job required.
- **Persisted state and invariants:** `field.wildlife.observations[]` with caps checked
  by `invariants-extra.ts` 584–595; the status read mutates nothing.
- **Observation/alert:** described above. The `NO_WILDLIFE_OBSERVATION` result for an
  all-zero scout on an unseamed field returns `costCents:0`, `damageModelActivated:false`,
  `enablingTool:'plant_field'` (`registry/wildlife.ts` 78–93).
- **Ledger/NAV settlement:** scouting posts `crop_protection`/`cash` at cost
  `scoutingCostCents(field.acres)` (94–106); status posts nothing. No sale outlet keys
  on wildlife observations, so advisory numbers cannot redirect settlement.
- **Exact source symbols:** `wildlifeObservation`, `recordWildlifeObservation`,
  `freshWildlifeObservation`, `observedWildlifePressure`,
  `observedWildlifePressureStatus`, `wildlifeObservationConfidencePct`,
  `wildlifeAlerts`, `wildlifeCropDamageComplaint`, `buildObservation`,
  `FieldObservation.wildlifeObservation`.
- **Evidence class:** **source-verified**.
