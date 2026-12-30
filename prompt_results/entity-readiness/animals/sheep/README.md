# Entity readiness audit — Sheep flock (`sheep`)

Static audit for `prompts/plan-prompt/animals-05-sheep.md`, re-derived from the current `src/` and `lat.md/` trees on 2026-12-28. No `bun test`, no full check chain, and no live provider or fixed-seed dispatcher probe was run in this pass.

## Verdict

**Partially functional** (technical support) — the sheep flock is a real, exposed, reachable, tick-driven entity with a live ration/copper trap, breeding lifecycle, shearing/wool clip, lamb grading, sale gates, manure and invariants. Two material gaps remain in the agent-facing disclosure layer: the pre-purchase guide returns dairy-cow prerequisites for sheep (SH-01/SH-04), and `buildObservation` has no forward heat-window advisory for sheep (SH-03).

- **Technical support: Partially functional.** Core loop wired end to end; disclosure gaps above, plus low-severity constant/schema drift.
- **Economic result: not established.** Source-only audit; no fixed-seed 365-day sheep run was executed, so no claim of flock profitability (or of the generic reference / seed 1) is made.

## Audit profile (fixed for any future probe)

| Parameter | Value |
|---|---|
| Seed | `farmbench` (engine default; no fixed-seed run executed) |
| Ruleset | `realism_v1` |
| Livestock detail | `individual` (`resolveLivestockDetail`) |
| Opening scenario | standard opening farm; no sheep at day 1 |
| Horizon | 365 crop days / 1,460 ticks |
| Evidence classes used | `source-verified` only (no `runtime-probed`, no new `committed-artifact` runs) |

## Stage verdicts

| # | Stage | Verdict | Primary gap |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Fully functional (source) | none |
| 2 | Housing and siting | Partially functional | SH-01/SH-04 pre-purchase siting guidance |
| 3 | Ration and nutrition | Fully functional (source) | none |
| 4 | Weather and thermal | Partially functional | SH-03 no sheep heat-window alert |
| 5 | Health and biosecurity | Fully functional (source) | none |
| 6 | Breeding and lifecycle | Fully functional (source) | none (147-day catalog/engine agree) |
| 7 | Daily management chores | Fully functional (source) | SH-06 low schema drift |
| 8 | Products and grading | Fully functional (source) | SH-05 wool unit drift |
| 9 | Sell, cull and price | Fully functional (source) | SH-08 lifespan literal |
| 10 | Manure and byproducts | Fully functional (source) | none |
| 11 | Death, disposal, disease failure | Fully functional (source) | none |
| 12 | Profit, invariants, repeatability | Partially functional (source-only) | no runtime probe |

## Evidence conventions

- **source-verified** — read directly in current source/tests/lat.md in this pass.
- **committed-artifact** — prior dated artifacts (not relied on for current status).
- **runtime-probed** — none in this pass.
- **historical** — prior finding ids cited for continuity only.

## Findings summary

| Id | Severity | Status | Summary |
|---|---|---|---|
| SH-01 | Medium | open | `get_livestock_guide` returns dairy-cow prerequisites for `sheep` |
| SH-02 | High | resolved | cattle mineral-mix pre-feed alert is live |
| SH-03 | Medium | open | no sheep forward heat-window alert in observation |
| SH-04 | Medium | open | no worst-siting disclosure before `buy_livestock` |
| SH-05 | Low | open | `WOOL_KG_PER_HEAD` 3.5 kg has no caller; live clip is 8 lb/head |
| SH-06 | Low | open | `manage_livestock` enum omits `shear`/`drench`; `famacha_score` maps to FEC |
| SH-07 | Low | open | sheep FEC/tag actions bypass the direct-chore phase allowance |
| SH-08 | Low | open | sheep cull uses literal `2190` instead of growth-curve `lifespanDays` |

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)

## Method

- Source-first: every claim below is `source-verified` against the current tree.
- Prior reports were used only to preserve finding ids; no prior finding was carried forward without re-deriving it.
- `prior/` and `probes/` (if present) were not touched.
