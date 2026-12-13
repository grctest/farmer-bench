# Hive-siting environmental hazards farmer - audit index

Lens: stock routes, water points and sprayer traffic make some apiary sites lethal, and siting scores plus drift exposure decide relocation, over a 365-day season.

Prompt: `prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/hive-siting-environmental-hazards-farmer/`

## Overall verdict

**Partial.** The siting model exists and is consequential once a seam exists: `assessHiveSiting` distinguishes stock, water and sprayer sites, the apiary tick cuts nectar flow, forage weather, colony health and hive value from the hazard, the neighbour distance feeds the hazard magnitude, and `reposition` rewrites the site kind. The chain is broken at two ends: the first `place` never persists the chosen site as the seam `siteKind`, so the hazard model is skipped (or runs on stale data) until a paid reposition; and no fixed-seed 365-day run measures whether hazard-aware siting pays, so "rewards careful siting" is unproven.

## Severity counts

Critical 0 - High 2 - Medium 7 - Low 4 (13 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes used

- **source-verified**: read directly in `src/` (or a committed artifact); exact file/symbol cited.
- **committed-artifact**: read from a checked-in JSON/Markdown artifact, not re-generated.
- **not re-probed**: runtime behavior was not observed; no dispatcher probe or season was run in this audit.

No runtime probe, no test suite and no model provider was used. All behavioral claims below are read from source or committed artifacts.

## Index

- [01-orientation.md](01-orientation.md) - stage 1: can the agent see sites, hazards and neighbours?
- [02-siting-score.md](02-siting-score.md) - stage 2: `assessHiveSiting` and the siting codes.
- [03-water-and-neighbours.md](03-water-and-neighbours.md) - stage 3: water points and sensitive neighbours.
- [04-placement-relocation.md](04-placement-relocation.md) - stage 4: `place`, `reposition`, move stress and cost.
- [05-drift-exposure.md](05-drift-exposure.md) - stage 5: `driftDepositionFactor` and the spray-drift roll.
- [06-honey-impact.md](06-honey-impact.md) - stage 6: how the hazard reaches colony strength, honey and sales.
- [07-profit.md](07-profit.md) - stage 7: is there a settled 365-day siting profit comparison?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and exact fixes.
- [verification.md](verification.md) - what was checked, how, and what was not re-probed.

## Resolved since the prior audit (re-verified in source)

- Water-point hazard is represented: `water_point` is a hive site kind (`src/farmbench/engine/state/foundation-seams.ts:116-124`) and is scored by `assessHiveSiting` (`src/farmbench/engine/apiary-quality.ts:768-779`).
- Site-dependent drift exists: `beeDriftExposureFactor` varies by placement standoff and wind geometry (`src/farmbench/engine/bees.ts:197-262`) and `driftDepositionFactor` varies by wind, direction and distance (`src/farmbench/engine/weather.ts:1624-1657`).
- `reposition` writes the new site kind into the seam (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1257-1262,1340-1347`), so a move can clear a hazard.

## Still open (top items)

- [HS-01] `manage_bees place` does not write `siteKind` unless the call carries a briefing - the first placement skips the siting model.
- [HS-02] No 365-day fixed-seed siting comparison; the persona counterfactual rewrites a static honey lot and never touches apiary siting.
- [HS-03] `assess_hive_siting` advertises `site` but reads only `siteKind`/`site_kind`; a typo or unknown kind silently scores `SITING_OK`.
- [HS-04] Hazard inputs are caller labels, never checked against persisted landscape (paddock water, field water distance, spray orders).
- [HS-05] Two disagreeing drift models; the persisted `driftExposureFactor` is the roll geometry, not the siting assessment.
