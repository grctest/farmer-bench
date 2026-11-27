# Beekeeper-coordination-bloom-spray farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** Pollinator label blocks, off-target drift, drift poisoning, beekeeper standing/fee dock and pollinator notices are all live and consequential. Coordination is **not** notice-only: an in-date notice suppresses drift health loss, the 12-point standing hit and the 25 % fee dock, and removes a 10 % spray-efficacy penalty. Gaps are that "adjacency" requires an explicit placement/seam rather than geometry, bee-hazard yield is a coarse boolean, and no season-level coordination payoff is published.

**Lens/persona.** Honey-only apiary, seed 1, public tools, no live provider. Spraying is in scope only as a hazard to bees, honey and standing.

## What works (source-verified)

- `application-constraints.ts#pollinatorAllowed:270` refuses a `bloomRestricted` product while bloom is on and colonies forage, via `checkApplicationLabel:440`; `#driftOffTarget:285` refuses wind toward a sensitive target ≥5 mph (`:353`).
- `bees.ts#createApiarySystem:993-1041` rolls spray drift using `weather.ts#driftDepositionFactor:1340` and `#driftSetbackDistanceM:1373`; drift health loss uses catalog `spray_drift_health_loss_points`. `#beekeeperFallout` (`apiary-quality.ts:913`) applies 12 standing points and 0.25 fee dock when hives are adjacent and uncoordinated. Runtime probe: uncoordinated `{standingHit:12, feeDockShare:0.25}`, coordinated `{0,0}`.
- `sprayer-hygiene.ts#notifyPollinators:521` records a field notice; `#pollinatorNoticeActive:591` reads it. The notice gates drift in `bees.ts:990-992,1021-1038`, fallout/fee dock in `bees.ts:1491-1509`, and spray efficacy in `crop-operations.ts:718-732` (10 % penalty without notice). Standing complaints are posted at `bees.ts:1630-1645`.
- `crop-quality.ts#beeHazardYieldFactor:1708` is a real 0.88 yield factor applied at `crop-completion.ts:2101-2104` using live colony state.

## What is broken or missing

1. **High** — No published fixed-seed season rewarding coordination (`scripted-year-baseline.json:16-20` all unprofitable; no coordination lens in `lifecycle-drivers-environmental.ts:13-19`).
2. **Medium** — Drift poisoning requires `entry.placement === 'spray_adjacent'` or a `SITING_SPRAYER_ROUTE` seam (`bees.ts:1021-1023`); a `near_bloom` hive physically beside a sprayed field takes no drift damage. Fix: derive adjacency from field/hive geometry.
3. **Medium** — `beeHazardYieldFactor` receives a boolean `coloniesForaging = state.apiary.some(...)` (`crop-completion.ts:2095-2104`), not live hive count/health. Fix: pass `effectiveHives`.
4. **Low** — `notifyPollinators` returns `NOT_FOUND` unless a sprayer is registered (`sprayer-hygiene.ts:527-528`); the enabling hint exists but adds a discovery step.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Application legality](stage-2-application-legality.md) · [3 Off-target drift](stage-3-off-target-drift.md) · [4 Colony poisoning](stage-4-colony-poisoning.md) · [5 Coordination](stage-5-coordination.md) · [6 Standing and yield](stage-6-standing-and-yield.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/compliance-trade.md#Application label checks/#Sprayer hygiene`, `lat.md/community-welfare.md#Community standing`, `lat.md/precision-agronomy.md`; `application-constraints.ts#pollinatorAllowed/#driftOffTarget`, `sprayer-hygiene.ts#notifyPollinators/#pollinatorNoticeActive`, `bees.ts#createApiarySystem`, `apiary-quality.ts#beekeeperFallout`, `crop-quality.ts#beeHazardYieldFactor`.

## Method / constraints

Source-first verification; pure-function probes with Node v26 type-stripping; no full season run (Bun unavailable), no live provider, no files outside the 8 output folders modified.
