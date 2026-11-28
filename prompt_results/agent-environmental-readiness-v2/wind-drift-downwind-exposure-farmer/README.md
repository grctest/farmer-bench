# Wind-drift / downwind-exposure farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — continuous deposition/complaint geometry is live, but there is no continuous hold-or-proceed gate, two disagreeing authorities exist, and the consequence is too small to matter.**

Lens: Continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure beyond binary label gates. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Wind/neighbour data visible; setback/deposition/complaint risk not fully surfaced.
- [stage-2-setback.md](stage-2-setback.md) — Setback scales with wind, but units disagree at the label boundary.
- [stage-3-deposition.md](stage-3-deposition.md) — Deposition is continuous, but uses the wrong field centroid.
- [stage-4-spray-decision.md](stage-4-spray-decision.md) — No continuous hold-or-proceed gate; boolean and continuous authorities disagree.
- [stage-5-neighbour-exposure.md](stage-5-neighbour-exposure.md) — Risk is continuous, but the complaint consequence is tiny.
- [stage-6-consequence.md](stage-6-consequence.md) — Complaints mutate standing, but too little to change behaviour.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a soil fertility injection.

## Key design docs

`lat.md/weather.md#Field weather`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, root `README.md`.

## Key symbols

`weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`; `application-constraints.ts#DRIFT_MIN_WIND_MPH`, `#driftOffTarget`, `#complaintLikely`; `crop-interventions.ts#applySprayDriftComplaints`; `community.ts#driftComplaintRisk`; `observe.ts#buildObservation`; `runner/lifecycle-drivers-environmental.ts#soilLens`.

## What works (source-verified / runtime-probed)

- [source-verified] `driftDepositionFactor` and `driftSetbackDistanceM` are continuous and consumed by settlement (`crop-interventions.ts:265-321`).
- [source-verified] `driftComplaintRisk` is continuous in wind/distance/bearing (`community.ts:571-609`) and complaints mutate standing (`crop-interventions.ts:327`).
- [runtime-probed] Seed-1 wind reaches 11.9 m/s, so the geometry is richer than a binary gate.

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [source-verified] No continuous hold-or-proceed decision: `driftComplaintRisk` is advisory in `get_drift_risk` (`community.ts:1653`) with no HOLD/PROCEED; default label policy books a violation+warning and the spray proceeds.
- [source-verified] Decision gate uses boolean `windTowardSensitive` while settlement uses continuous geometry — two disagreeing authorities.
- [committed-artifact] All seeds unprofitable; the counterfactual is a soil N/P/K injection.

## Findings

7 current (reproducing) findings: W-01, W-02, W-03, W-04, W-05, W-06, W-07. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
