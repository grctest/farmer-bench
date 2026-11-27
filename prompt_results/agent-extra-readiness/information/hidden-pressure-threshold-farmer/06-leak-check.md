# Stage 6 — Leak check

## Question

Does any tool, alert or notice expose the raw hidden `wildlife` draw?

## Intended contract

`lat.md/precision-agronomy.md#Vertebrate pests:59-71`: pressure stays hidden; only noisy sightings and derived alerts are public.

## Evidence

- **Source-verified:** public surfaces are `tools/registry/wildlife.ts#scout_wildlife` (`:28-100`, calls `wildlifeObservation`), `#get_wildlife_status` (`:142-199`, calls `observedWildlifePressureStatus`/`wildlifeTreatmentDecision`), `tools/registry/info-economy.ts#get_scouting_history:645` (scouting records), and `wildlife.ts#wildlifeAlerts:710+` (built from `observedWildlifePressure`, never `wildlifePressure`). None calls `wildlifePressure` for output; `wildlifeFieldFactor` uses it internally for yield only.
- **Runtime-probed:** day-8 seed-1 dispatcher `scout_wildlife` returned only `values` (all 0, no crop seam) and `get_wildlife_status` returned `observedPressure:null`, `lastObservation:null` before scouting and noisy values after; neither payload equalled the hidden object. Engine-level probe confirms nonzero hidden truth exists at day 180, so the all-zero day-8 reading is a seam/vulnerability-window effect, not absence of the mechanic.
- **Source-verified:** `wildlifeObservation:236` explicitly omits hidden truth; `observedWildlifePressureStatus:505-532` returns max observed pressure and age.

## Verdict

**Works.** No raw hidden draw surfaced in source or probes. No finding at this stage.
