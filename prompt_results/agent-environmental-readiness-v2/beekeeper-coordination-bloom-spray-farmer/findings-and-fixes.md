# Findings and fixes — beekeeper-coordination-bloom-spray farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F36-01 — High — No profitable fixed-seed coordination season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has a static `standing` patch (`:80-87`) but no `beekeeper_coordination` careful/control season.
**Fix:** add a `beekeeper_coordination` lens to `ENVIRONMENTAL_LENSES` with NAV/profit and standing deltas.

## F36-02 — Medium — Hive adjacency is a label, not geometry
**[S]** `bees.ts:1021-1023` gates drift exposure on `placement === 'spray_adjacent'` or `siting.code === 'SITING_SPRAYER_ROUTE'`. A `near_bloom` hive placed beside a sprayed blooming field takes no drift roll, even though `driftDepositionFactor` geometry is computed at `:1004-1010` and `assessHiveSiting` derives the code from a `siteKind` seam (`apiary-quality.ts:675-725`).
**Fix:** compute `driftExposureFactor` from `driftDepositionFactor` using seeded hive/field locations for all placements, not just the two label cases.

## F36-03 — Medium — Bee-hazard yield factor uses a boolean, not live colony dose
**[S]** `crop-completion.ts:2095-2104` passes `coloniesForaging = state.apiary.some(entry => entry.colony.population > 0 && ...)` to `crop-quality.ts#beeHazardYieldFactor:1709-1715`, which returns a flat 0.88. **[R]** factor = 0.88 for any ≥1 live colony; no dose/graded response.
**Fix:** pass `effectiveHives` (count/health) and a graded hazard factor instead of a boolean.

## F36-04 — Low — Notice prerequisite undiscoverable without a registered sprayer
**[S]** `sprayer-hygiene.ts#notifyPollinators:527-528` returns `NOT_FOUND` unless `hygieneFor(state)` exists; enabling hint is `manage_sprayer register`.
**Fix:** auto-register on first `manage_sprayer action:notify`, or surface the prerequisite in `get_bee_spray_status`.

## F36-05 — Low — Field-level notice protects all hives equally
**[S]** `pollinatorNoticeActive:591-606` keys notices by `fieldId` only; `bees.ts:1021-1051` grants full protection to every hive targeting that field regardless of placement or distance.
**Fix:** grade notice protection by the same drift-exposure geometry used to assess harm.

## Previously reported, now resolved / no longer reproducing (verified this run)
- `pollinatorAllowed`/`driftOffTarget` enforced in the spray path — **[S]** still live.
- `beekeeperFallout` docks standing and fee: [R] `{standingHit:12, feeDockShare:0.25}` for adjacent + bloom spray + no coordination — still live.
- `notifyPollinators` changes drift, health, efficacy, fee and standing (not notice-only): `bees.ts:990-992`, `:1493` — **[S]** still live.
- `spray_adjacent` exposure applied to colonies and honey gain via `createApiarySystem` — **[S]** still live (adjacency-label gap F36-02 is a refinement, not a dead mechanic).
- Note: older claim "`beeHazardYieldFactor` uses live colony state" was overstated — it is a live-colony *boolean*, retained as F36-03.
