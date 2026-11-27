# Wind-drift / downwind-exposure farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** Continuous wind/distance geometry is real and reaches neighbour complaints at settlement, and the drift-risk read now uses seeded wind direction; but a continuous hold-or-proceed gate is absent under the default label policy, and the lens counterfactual prices soil fertility rather than drift.

Lens: continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure beyond binary label gates. Persona: fixed seed `"1"`, 365-day tool-call season, no live provider. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes run with Node 26 type-stripping (no `bun`). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Continuous wind, direction and neighbour locations are observable.
- [stage-2-setback.md](stage-2-setback.md) — Setback scales continuously with wind speed.
- [stage-3-deposition.md](stage-3-deposition.md) — Continuous deposition factor drives complaint probability.
- [stage-4-spray-decision.md](stage-4-spray-decision.md) — No continuous hold/proceed gate by default; only strict mode hard-blocks.
- [stage-5-neighbour-exposure.md](stage-5-neighbour-exposure.md) — Distance/direction-driven risk is continuous and published.
- [stage-6-consequence.md](stage-6-consequence.md) — Complaints dock standing and feed prices/terms.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a soil N/P/K injection.

## Key design docs

`lat.md/weather#Field weather`, `lat.md/compliance-trade#Application label checks`, `lat.md/community-welfare#Community standing`, `lat.md/tool-domains#Work-order tools`, root `README.md`.

## Key symbols

`weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`; `application-constraints.ts#DRIFT_MIN_WIND_MPH`, `#driftOffTarget`, `#complaintLikely`; `community.ts#driftComplaintRisk`, `#recordNeighbourComplaint`; `crop-interventions.ts#applySprayDriftComplaints`; `tools/registry/community.ts#get_drift_risk`; `tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`.

## What works (source-verified / probed)

`driftSetbackDistanceM` widens the buffer by `max(0,wind−5)×6 m` (`weather.ts:1373-1384`); `driftDepositionFactor` is continuous in bearing, distance and wind push (`:1340-1370`); both are consumed in `applySprayDriftComplaints` (`crop-interventions.ts:265-321`); `get_drift_risk` now defaults to seeded wind direction (`registry/community.ts:1638-1645`). `[runtime-probed]` seed 1 max wind 11.9 m/s, 221 unique directions; setback 30 m at 2 m/s vs 72 m at 12 m/s; deposition 0.60 downwind vs 0 upwind.

## What is broken (source-verified)

Default label policy does not hard-block wind/drift (`lat.md/tool-domains#Work-order tools`, `work-order-label-checks.ts`); `driftOffTarget` and `complaintLikely` use a boolean `windTowardSensitive` caller flag, not geometry; the lens counterfactual is `soilLens(..., FERTILE, DEPLETED)` with no drift input. See [findings-and-fixes.md](findings-and-fixes.md).
