# FarmBench entity audit: `corn` (Corn (field))

Source-first audit of the single field-corn entity, executed from
`prompts/plan-prompt/crops-01-corn.md`. No tests, check chain or live model
provider were run.

## Fixed scenario for every claim

| Knob | Value |
|---|---|
| Seed | `corn-audit-01` (caller seed string; every seeded draw is keyed by it) |
| Ruleset | `realism_v1` - the only ruleset `resolveRunConfig` emits |
| Difficulty / observability | `standard` / `full` |
| Opening scenario | `buildStartingState` default: field `F-001`, 40 ac, leased `home_place_40` (soil class B), loam soil pH 6.5 / OM 4.2%, cash 10,000,000c, operating line 5,000,000c, starting fleet incl. `planter_8row`, `combine_class7`, `grain_header_20ft`, `corn_header_8row`, `grain_truck_25t`, `sprayer_pull_60ft`; two opening zones plus a 1 m grid |
| Horizon | 365 days / 1,460 ticks. A second corn season is only reachable on a 730-day run, so continuous-corn durability is reasoned from source, never probed |

## Evidence classes used

- **source-verified** - read directly from current `src/` code.
- **committed-artifact** - read from committed catalog JSON (`catalog/data/...`).
- **runtime-probed** - *none*. No probe was authorized or run; every runtime
  statement below is marked **not re-probed**.
- **historical** - prior reports / prompt notes, never used to establish status.

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The corn loop is wired end to
  end in source (identity -> planting -> growth/stress -> harvest -> storage ->
  sale -> ledger -> NAV -> invariants), but the default opening field settles
  through the zoned path, which materially diverges from the whole-field path
  the design docs describe, and several advertised corn mechanics are dead or
  asymmetric.
- **Economic viability: Not verifiable** (source-only provisional arithmetic;
  no runtime probe). At the catalog ceiling the opening 40-ac corn budget is
  plausibly thin-positive; at wet harvest or average yield it can be negative.
  One seed never establishes crop profitability.

## Finding counts (see `findings-and-fixes.md`)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 6 |
| Medium | 10 |
| Low | 5 |

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity, catalog and discovery | [stage-01-identity.md](stage-01-identity.md) | Partially functional |
| 2 | Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) | Partially functional |
| 3 | Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) | Partially functional |
| 4 | Weather and climate | [stage-04-weather.md](stage-04-weather.md) | Partially functional |
| 5 | Management practices | [stage-05-practices.md](stage-05-practices.md) | Partially functional |
| 6 | Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Partially functional |
| 7 | Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Partially functional |
| 8 | Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Partially functional |
| 9 | Harvest execution and grading | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) | Partially functional |
| 10 | Sale economics by grade | [stage-10-sale-economics.md](stage-10-sale-economics.md) | Partially functional |
| 11 | Storage | [stage-11-storage.md](stage-11-storage.md) | Partially functional |
| 12 | Unsellable and failed output | [stage-12-unsellable.md](stage-12-unsellable.md) | Partially functional |
| 13 | Profit, invariants and repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Partially functional |

Cross-cutting evidence and the no-probe declaration live in
[verification.md](verification.md).

## Reading guide

Each stage document carries (a) an **evidence matrix** labelling every material
claim with its evidence class, and (b) the **complete trace**
tool/schema -> registration/availability -> handler -> engine mutation ->
scheduler/Night -> persisted state/invariants -> observation -> ledger/NAV ->
exact source symbol -> evidence class. Findings are referenced by id
(`FB-CORN-nn`) and fixed in `findings-and-fixes.md` with a positive and a
negative regression scenario.
