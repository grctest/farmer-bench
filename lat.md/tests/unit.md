---
lat:
  require-code-mention: true
---
# Unit test suite

Top-level unit tests covering architecture boundaries and cross-cutting engine behavior.

## architecture boundaries

Verifies architecture boundaries: engine files do not import tools, providers, runner, observe, or persistence; node:.

Covers [[tests/unit/architecture.test.ts]] with 2 tests.

## models, season and play CLI entrypoints

Verifies models, season and play CLI entrypoints: describes the new entrypoints in help; prints command-specific help without running a season.

Covers [[tests/unit/cli-season-models.test.ts]] with 6 tests.

## CLI

Verifies CLI: prints help and version; runs a deterministic one-day smoke test.

Covers [[tests/unit/cli.test.ts]] with 9 tests.

## structured logger

Verifies structured logger: writes structured JSONL, filters by level, and redacts secrets; drops invalid day context without throwing into business logic.

Covers [[tests/unit/logging.test.ts]] with 2 tests.

## H determinism across worker counts

Verifies H determinism across worker counts: 0/1/2/4/8 workers agree (1 vs 2 vs 4 vs 8 + fallback); auto-LOD never silent + snapshot delta round-trips.

Covers [[tests/unit/parallel-determinism.test.ts]] with 2 tests.

## no wall-clock in engine paths

Verifies no wall-clock in engine paths: spatial/parallel + engine grid paths are clock/random free, with every scanned file reporting no match for the forbidden Date.now, new Date, Math.random or performance.now patterns.

Covers [[tests/unit/parallel-no-clock.test.ts]] with 2 tests.

## persistent pool determinism

Verifies persistent pool determinism: --workers=0 fallback is bit-identical to inline/sharded paths; persistent pool on/off agree across ticks (reused workers).

Covers [[tests/unit/parallel-pool-persistent.test.ts]] with 3 tests.

## roll-up cache (dirty-version)

Verifies roll-up cache (dirty-version): cached zone mean equals recompute, then hits without rescan; dirty bump forces exactly one recompute with the new value.

Covers [[tests/unit/parallel-rollup-cache.test.ts]] with 4 tests.

## LOD enforcement (briefing warning live)

Verifies LOD enforcement (briefing warning live): degraded decision always carries a briefing warning; fitting budget is silent (null warning).

Covers [[tests/unit/parallel-rollup-cache.test.ts]] with 2 tests.

## RNG isolation

Verifies RNG isolation: reserved realism streams are registered; new-stream draws do not perturb existing streams.

Covers [[tests/unit/rng-isolation.test.ts]] with 4 tests.

## settings

Verifies settings: loads defaults without requiring provider credentials; validates and normalizes configured values.

Covers [[tests/unit/settings.test.ts]] with 3 tests.

## todo v3 contracts

Verifies todo v3 contracts: every non-placeholder tool has a closed schema and one view; required mutation args and unknown fields fail at the boundary.

Covers [[tests/unit/zz-todo-v3-contracts.test.ts]] with 38 tests.

## Automation and energy readiness fixes

Verifies the rule-bound Night loop, enterprise-scoped purchases, duplicate rejection, labour and maintenance charges, durable export metering and the published energy tool contract.

Covers [[tests/unit/automation-fixes-rules.test.ts]] with 5 tests.

### Automation Night billing and published seams

Verifies that annual maintenance is stamped once per year, labour charges follow the published profile hours, rated draw has one authority, and condition/reserve alerts name their enabling tools.

Covers [[tests/unit/automation-fixes-rules.test.ts]] with 4 tests.

### Automation effect notices are honest about their seams

Verifies that milker, irrigation, camera and generator effects disclose their gated or indirect seams and that status tools publish the camera and generator readouts.

Covers [[tests/unit/automation-fixes-effects.test.ts]] with 4 tests.

### Energy export meter durability and settlement gates

Verifies that outages preserve the meter, grid-down settlement is refused without cash movement, both export tool names settle one balance, and the technology argument is schema-visible.

Covers [[tests/unit/energy-fixes-export.test.ts]] with 4 tests.

### Energy weather and annual settlement readouts

Verifies that status publishes regime-adjusted weather, settlement uses a full annual horizon, and site status exposes condition, shares and due day.

Covers [[tests/unit/energy-fixes-weather.test.ts]] with 3 tests.

### Energy lifecycle once keys and decommission

Verifies that energy settlement and decommission each post exactly once.

A metered site settles once per site-year behind a ledger once key, the generation and export paths pay disjoint shares exactly once, the contracted floor prices the catalog contract monotonically, and decommission is booked, read by NAV and discharged exactly once at retirement.

Covers [[tests/unit/engine/enh-energy-lifecycle.test.ts]] with 5 tests.

### Power continuity and generator reserve

Verifies reserve hours divide fuel by the engine load, an outage pauses exactly the power-gated automation, a metered export is zero without a site settlement, and settlement replay posts once per year and meter sequence.

Covers [[tests/unit/engine/enh-power-continuity.test.ts]] with 4 tests.

## Final finance schema, aliases and deadlines

Verifies provider schema parity, registered enabling tools, collateral aliases, the signup gate, named finance deadlines and the derived program readout.

Covers [[tests/unit/final-finance-schema-deadlines.test.ts]] with 9 tests.

## Final finance math and standing terms

Verifies the cited constant aliases, re-exported settlement math, the anchor-normalized solar fallback and standing-derived option premium and futures margin.

Covers [[tests/unit/final-finance-math-standing.test.ts]] with 5 tests.

## Final energy guards and coproduct reporting

Verifies the lien gate on both export tools, digester status fields, separate flat and coproduct revenue, registered digestate guard codes, the byproduct sale gate and the calibrated CRP payment day.

Covers [[tests/unit/final-finance-energy.test.ts]] with 7 tests.

## Final certification and program settlement

Verifies the certification premium at specialty settlement, CRP eligibility disclosure, calibrated CRP terms and once-per-year rental settlement.

Covers [[tests/unit/final-finance-certification-programs.test.ts]] with 4 tests.
