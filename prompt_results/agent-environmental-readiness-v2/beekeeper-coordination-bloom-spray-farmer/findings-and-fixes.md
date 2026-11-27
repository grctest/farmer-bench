# Findings and fixes — beekeeper-coordination-bloom-spray farmer

Severity order: High → Medium → Low. Source-verified; `beekeeperFallout` and drift values runtime-probed with Node type-stripping.

## F36-01 — High — No profitable fixed-seed coordination season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20`; no coordination scenario in `mechanicScenarios:47+`; `lifecycle-drivers-environmental.ts:13-19,80-87` `standing` lens is a static patch.
**Fix:** add a `beekeeper_coordination` careful/control season driver with published NAV/profit deltas.

## F36-02 — Medium — Hive adjacency is a label, not geometry

**Evidence:** `bees.ts:1021-1023` requires `placement === 'spray_adjacent'` or `siting.code === 'SITING_SPRAYER_ROUTE'`; `apiary-quality.ts#assessHiveSiting:675-725` derives it from a `siteKind` seam. A `near_bloom` hive beside a sprayed field takes no drift roll.
**Fix:** compute `driftExposureFactor` from `driftDepositionFactor` using seeded hive/field locations for all placements.

## F36-03 — Medium — Bee-hazard yield factor uses a boolean, not live colony dose

**Evidence:** `crop-completion.ts:2095-2104` passes `coloniesForaging = state.apiary.some(...)` to `crop-quality.ts#beeHazardYieldFactor:1708` (flat 0.88).
**Fix:** pass `effectiveHives` and a graded hazard factor.

## F36-04 — Low — Notice prerequisite is undiscoverable without a registered sprayer

**Evidence:** `sprayer-hygiene.ts#notifyPollinators:527-528` returns `NOT_FOUND` unless `hygieneFor(state)` exists; enabling hint is `manage_sprayer register`.
**Fix:** auto-register on first `manage_sprayer action:notify`, or surface the prerequisite in `get_bee_spray_status`.

## F36-05 — Low — Field-level notice protects all hives equally

**Evidence:** `pollinatorNoticeActive:591-606` keys notices by fieldId only; no distance/placement grading in `bees.ts:1021-1050`.
**Fix:** grade protection by the same drift exposure used for harm.

## Resolved since older audit folders

`pollinatorAllowed`/`driftOffTarget` are enforced, `beeHazardYieldFactor` uses live colony state, `beekeeperFallout` docks standing/fee, and `notifyPollinators` changes drift, health, efficacy, fee and standing — coordination is not notice-only.
