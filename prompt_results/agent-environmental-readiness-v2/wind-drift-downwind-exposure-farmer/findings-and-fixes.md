# Findings and fixes — wind-drift / downwind-exposure farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: continuous wind-and-distance spray drift only.

## Current findings

### F1 — High [S] Label gate and settlement still disagree on drift
`driftOffTarget`/`complaintLikely` (`application-constraints.ts:383,392`) still take caller booleans such as `windTowardSensitive` (`:451,1415`), while settlement uses continuous `driftDepositionFactor`/`driftComplaintRisk` (`crop-interventions.ts:294-321`). A label preflight can report safe while settlement computes exposure. **Fix:** derive the booleans from the same wind/distance geometry (or deprecate caller direction flags) and keep one authority. **Positive regression:** a downwind sensitive neighbour flips both the label boolean and the continuous risk. **Negative regression:** a calm upwind field returns safe in both paths.

### F2 — High [S][A] Profit lens is a fertility proxy, not a drift decision
`lensCounterfactuals['wind-drift-downwind-exposure-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-780`) is `soilLens('soil.organicMatterPct + N', FERTILE, DEPLETED, ['sheltered','wind-drifted'])`, carrying the shared soil-lens delta; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** drift-specific hold-vs-proceed driver on a windy day with a published NAV band and profitable seed. **Positive regression:** hold arm avoids the complaint fine and out-Navs the proceed arm at fixed soil. **Negative regression:** equal-wind arms produce equal NAV.

### F3 — Medium [S] Deposition centroid differs from the hail centroid
`crop-interventions.ts:271` derives the drift source from `fieldLocationFromId(field.id)`, while hail uses `microclimate.locationM` (`agronomy.ts:1190-1192`) settable via `set_field_microclimate`. Repositioning a field changes hail exposure but not spray-drift deposition. **Fix:** use `fieldWeatherProfileForField(field).locationM` for deposition so both hazards share one centroid. **Positive regression:** moving a field downwind changes both hail and drift intensity. **Negative regression:** a field with no explicit profile still resolves a stable centroid in both paths.

### F4 — Medium [S] Drift consequence is too small to change a profit-maximising decision
`recordNeighbourComplaint` docks 12 standing (`community.ts:516-533`) with a bounded terms multiplier, and neighbour standing is absent from `FieldObservation`. A high-risk spray is rationally still worth proceeding. **Fix:** publish neighbour standing and add a calibrated fine/complaint-count consequence with a paired counterfactual. **Positive regression:** a filed drift complaint reduces NAV measurably and appears in observation. **Negative regression:** a complaint-free season shows no standing or NAV debit.

## Resolved since the prior audit

- **Former W-01 — no continuous hold-or-proceed gate:** RESOLVED. `sprayDriftDecision` (`application-constraints.ts`) is wired into `tools/registry/field-work.ts:282` and `engine/observe-views.ts:1833`, consuming continuous risk and the published `DRIFT_RISK_TOLERANCE`. [S]
- **Former W-05 — caller wind defaults/overrides unlabeled:** RESOLVED. `get_drift_risk` defaults wind from seeded weather and labels overrides advisory (`community.ts:1633-1645`); seeded-wind defaults are live. [S]
- **Former W-06 — mph vs m/s mismatch:** RESOLVED. `MPH_PER_MS` and `windMphFromMs` (`application-constraints.ts`) provide canonical unit conversion at the boundary. [S]

## Verified working (not findings)

`driftSetbackDistanceM`/`driftDepositionFactor` (`weather.ts`) are continuous in wind, distance and bearing and consumed by settlement (`crop-interventions.ts:265-321`); `driftComplaintRisk` is continuous (`community.ts:571-609`); `SPRAY_DRIFT_RISK_TOLERANCE` (`community.ts`) is published; complaints mutate standing and post an enabling-tool notice. No runtime probe or artifact regeneration.
