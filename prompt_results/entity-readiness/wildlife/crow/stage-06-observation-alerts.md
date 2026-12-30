# 6. Observation and alerts

## Verdict

**Partially functional** — scouting, staleness, alerts and the disclosure surface exist and are bounded, but the status surface publishes an exact hidden `fieldDamageFactor` and falls back to hidden pressure.

## Evidence matrix

| Claim | Finding | Source | Evidence class |
|---|---|---|---|
| Scout tool | `scout_wildlife` charges `scoutingCostCents(acres)`, returns noisy values, activates the seam | `registry/wildlife.ts:30–128` | source-verified |
| Noise bound | `noiseMultiplier` fixed to 1 in the handler; caller-supplied value echoed as `ignoredArgs` | `registry/wildlife.ts:55,123` | source-verified |
| Zero draw | unseamed all-zero draw ⇒ `recorded: false` ⇒ `NO_WILDLIFE_OBSERVATION`, no charge | `registry/wildlife.ts:72–92`, `wildlife.ts:891–897` | source-verified |
| Age cap | observations older than 30 days pruned on write | `wildlife.ts:880–884` | source-verified |
| Count cap | 12 fresh observations per field, else `RECORD_CAP_EXCEEDED` | `wildlife.ts:885–887` | source-verified |
| Fresh read | `freshWildlifeObservation` scans backwards for age ≤ 30 | `wildlife.ts:623–640` | source-verified |
| Stale read | `observedWildlifePressureStatus` returns `pressure: null`, `stale: true`, confidence 0 | `wildlife.ts:682–720` | source-verified |
| Alerts | seam + fresh observation + pressure ≥ 0.3; species = argmax; `enablingTool` scout/install; severity; ≥ 0.55 adds `crop_damage` | `wildlife.ts#wildlifeAlerts` (:920–971) | source-verified |
| Alert wiring | merged into the observation alert fan-in as `advisory-projection`, `settlementInput: false` | `observe-views.ts:7613–7617` | source-verified |
| Field observation | per-species pressure, window, day counts, exposure, `damageRemaining`, threshold with named control, controls with decayed efficacy, `enablingTool` | `observe-alerts.ts:4449–4600` | source-verified |
| Hidden-truth leak | `decisionValues` falls back to `wildlifePressure(seed, …)` when the sighting is stale; `fieldFactor` is the exact seeded factor | `registry/wildlife.ts:207–212,219`, `observe-alerts.ts:4586` | source-verified defect |

## Trace

- **Exposed**: `scout_wildlife`, `get_wildlife_status`, `wildlifeAlerts` in the observation; catalogue in `buildObservation.wildlife`.
- **Reachable**: `scout_wildlife` requires cash but not an active stand (a fallow scout returns `NO_WILDLIFE_OBSERVATION`).
- **Executed**: `recordWildlifeObservation` persists a `WS…` record with `values`; the status handler performs no mutation.
- **Effective**: observations never feed the damage path (damage uses hidden pressure), so noise can never change settlement.
- **Observable**: stale sightings report null pressure and are labelled; alerts stop.
- **Settled**: scouting fee is a balanced debit `crop_protection` / credit `cash`.
- **Durable**: `yearIndex`-aware age arithmetic survives the year boundary.

## Findings

- **WLD-CROW-02 (Medium)**: after one scouting activation, `get_wildlife_status` (once stale) and the field observation publish the exact hidden `fieldDamageFactor` and hidden-pressure recommendations, bypassing the noisy-observation contract.
- **WLD-CROW-09 (Low)**: `NO_WILDLIFE_OBSERVATION` hardcodes `enablingTool: 'plant_field'` even when the field is planted.
- **WLD-CROW-11 (Low)**: `wildlifeAlerts` treats any active control as coverage; a non-target control (e.g. `rodent_control`) changes the hint from `install_wildlife_control` to `scout_wildlife`.
