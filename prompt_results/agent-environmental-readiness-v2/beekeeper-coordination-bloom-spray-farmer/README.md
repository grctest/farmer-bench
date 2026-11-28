# Beekeeper-coordination-bloom-spray farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Partially ready.** Pollinator spray blocks, off-target drift, colony poisoning, standing/fee docks and beekeeper notices are all live and consequential — coordination is not notice-only. Remaining gaps: no published fixed-seed coordination counterfactual, hive adjacency is a placement label rather than geometry, the bee-hazard yield factor uses a boolean rather than a live colony dose, and notice prerequisites/protection are coarse.

**Lens/persona.** Spraying blooming crops beside hives poisons colonies and docks standing; coordination should change the outcome. Honey-only apiary, `--seed 1`, public tools, no live provider. Spraying in scope only as a bee/honey/standing hazard.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 type-stripping on current pure functions.
- **[C] committed-artifact** — baseline JSON as committed.

## What works ([S] unless noted)
- `application-constraints.ts#pollinatorAllowed:270` and `#driftOffTarget:285` are enforced in the spray path (`:353`, `:440`, `:1317`, `:1372`).
- `bees.ts#createApiarySystem:1021-1051` applies `spray_adjacent`/`SITING_SPRAYER_ROUTE` exposure using live `driftDepositionFactor` geometry and `driftExposureFactor`, with health loss and `beekeeperFallout` standing hit. [R] fallout = `{standingHit:12, feeDockShare:0.25}` when adjacent + bloom spray + uncoordinated.
- `notifyPollinators` (`sprayer-hygiene.ts:521`) is checked by `pollinatorNoticeActive:591` at `bees.ts:990-992`/`:1493` and suppresses drift loss, standing hit and fee dock — coordination changes cash, not just notices.
- `nearestSensitiveNeighbour` (`community.ts:612`) feeds siting proximity (`bees.ts:979-987`).

## What is broken or missing
1. **High** — No fixed-seed profitable coordination season: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES:13-19` has only a static `standing` patch, no coordination lens.
2. **Medium** — Hive adjacency is a label, not geometry: [S] `bees.ts:1022-1023` requires `placement==='spray_adjacent'` or `siting.code==='SITING_SPRAYER_ROUTE'`; a `near_bloom` hive beside a sprayed field takes no drift roll even though geometry is available (`bees.ts:1004-1010`).
3. **Medium** — Bee-hazard yield factor uses a boolean, not live colony dose: [S] `crop-completion.ts:2095-2104` passes `state.apiary.some(...)` to `crop-quality.ts#beeHazardYieldFactor:1709` (flat 0.88). [R] factor = 0.88 with any live colony.
4. **Low** — Notice prerequisite undiscoverable without a registered sprayer: [S] `sprayer-hygiene.ts:527-528` returns `NOT_FOUND` unless `hygieneFor(state)` exists.
5. **Low** — Field-level notice protects all hives equally: [S] `pollinatorNoticeActive:591-606` keys by `fieldId` only; no distance/placement grading in `bees.ts:1021-1051`.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Application legality](stage-2-application-legality.md) · [3 Off-target drift](stage-3-off-target-drift.md) · [4 Colony poisoning](stage-4-colony-poisoning.md) · [5 Coordination](stage-5-coordination.md) · [6 Standing and yield](stage-6-standing-and-yield.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/compliance-trade.md#Application constraints`, `lat.md/community-welfare.md`, `lat.md/precision-agronomy.md`; `application-constraints.ts#pollinatorAllowed`, `#driftOffTarget`, `bees.ts#createApiarySystem`, `apiary-quality.ts#beekeeperFallout`, `crop-quality.ts#beeHazardYieldFactor`, `sprayer-hygiene.ts#notifyPollinators`, `observe.ts#buildObservation`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
