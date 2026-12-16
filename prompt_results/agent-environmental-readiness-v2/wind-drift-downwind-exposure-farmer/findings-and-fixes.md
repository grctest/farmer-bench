# Findings and fixes - wind drift

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. Label gate and community decision use different curves and tolerances

- Evidence: `src/farmbench/engine/application-constraints.ts#driftOffTarget`
  is binary (wind >= 5 mph and toward sensitive);
  `#complaintLikely` is a 2x-buffer cliff; `#sprayDriftDecision` is continuous
  with `DRIFT_RISK_TOLERANCE = 0.35`, while
  `src/farmbench/engine/community.ts#sprayDriftDecision` delegates with
  `SPRAY_DRIFT_RISK_TOLERANCE = 0.25`. Settlement
  (`crop-interventions.ts#applySprayDriftComplaints`) uses the continuous
  deposition.
- Impact: three thresholds for one hazard; the agent can pass the label gate and
  still be charged a complaint (or hold unnecessarily).
- Fix: compute one `driftRisk` from `driftDepositionFactor` at the tool boundary
  and feed `sprayDriftDecision` with one published tolerance; keep
  `driftOffTarget` only as the regulatory floor.

### M2. Setback is direction-blind

- Evidence: `src/farmbench/engine/weather.ts#driftSetbackDistanceM` takes only
  `baseBufferM` and `windMs`.
- Fix: widen by the downwind component
  (`max(0, cos(alignment)) * windMs`) and test that upwind vs downwind sprays
  differ.

### M3. No pre-spray exposure readout

- Evidence: the deposition number is consumed by settlement and the
  observation tail, not returned on the spray order preview.
- Fix: include `driftRisk`, nearest sensitive neighbour and distance in the
  `spray_field` dry-run/preview data.

## Low

### L1. Hard 2 km deposition horizon

- Evidence: `maxDistanceM = max(distance, 2_000)` in `driftDepositionFactor`
  zeroes decay exactly beyond 2 km.
- Fix: use `distance + maxDistanceM` or a smooth exponential tail so the
  function is continuous past the default horizon.

### L2. Setback coefficient uncalibrated

- Evidence: `6 m per m/s` is a bare constant.
- Fix: tag it in `PROVISIONAL_REGISTER` with a source or a band.

## Checked and working

- `driftDepositionFactor` is continuous, bounded, directional and unit-consistent.
- `applySprayDriftComplaints` uses real geometry and a seeded roll with a spray-guard modifier.
- `driftComplaintRisk` is continuous in wind and distance.
- Complaints mutate standing and feed market terms; response actions exist.
- `MPH_PER_MS`/`windMphFromMs` give one unit conversion.
