# Winter wheat (`winter_wheat`) — standalone FarmBench entity audit

Index for the one-entity audit defined by `plan-prompt/crops-04-winter-wheat.md`. Scope is the `winter_wheat` field crop end to end; other entities appear only where winter wheat directly depends on them (machines, hired sprayer/combine, buyers, a bin, the straw byproduct channel).

## Audit frame

| Item | Value |
|---|---|
| Entity | `winter_wheat` / "Winter wheat" |
| Seed | `ww-audit-2026` (fixed, recorded) |
| Ruleset | `standard` |
| Opening scenario | Opening farm with cash and a managed loam field; one field planted to winter wheat in the autumn window |
| Horizon | 730 days (2 crop years) for the wheat life cycle; the default 365-day horizon is evaluated separately |
| Runtime | **Not re-probed.** No dispatcher probe, `bun test`, check chain, or live provider was run. No runtime success is claimed. |
| Evidence classes | `source-verified` (current `src/` read this session), `committed-artifact` (`lat.md/`, README, CHANGELOG, `docs/reference`), `historical` (prior audits — not used for status), `runtime-probed` (none) |

All material claims in the stage documents are labelled with one of the four evidence classes. A `source-verified` claim may establish an impossibility (e.g. a harvest window outside the horizon) but never a successful dispatcher run.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The catalog identity, soil/timing curves, vernalization gate, nutrient uptake, moisture/grinding/grade physics, storage rot, and grade-aware settlement are present in current source. Several of the crop's defining seams are missing or unwired: the cross-year harvest has no live scheduling consumer, vernalization progress is not observable, Fusarium spray timing is not stage-gated, sprout damage is entirely absent, and `straw_yielding` produces no byproduct lot.
- **Economic viability: Not verifiable.** No runtime probe was authorized. Source-only arithmetic shows that the default 365-day horizon cannot reach the `year_offset = 1` harvest at all; any profit claim would require a 2-year run and a measured NAV/cash result. Generic reference profitability is not used as proof for this entity.

## Finding counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 1 | WW-01 |
| High | 4 | WW-02, WW-03, WW-04, WW-05 |
| Medium | 4 | WW-06, WW-07, WW-08, WW-09 |
| Low | 3 | WW-10, WW-11, WW-12 |

## Stage verdicts

| # | Stage | Document | Verdict |
|---:|---|---|---|
| 1 | Identity, catalog and discovery | [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) | Partially functional |
| 2 | Site and soil: best and worst ground | [stage-2-site-and-soil.md](stage-2-site-and-soil.md) | Fully functional |
| 3 | Nutrition: good and bad | [stage-3-nutrition.md](stage-3-nutrition.md) | Fully functional |
| 4 | Weather and climate: good and bad | [stage-4-weather-and-climate.md](stage-4-weather-and-climate.md) | Partially functional |
| 5 | Management practices: best and worst | [stage-5-management-practices.md](stage-5-management-practices.md) | Partially functional |
| 6 | Planting calendar: right, too early, too late | [stage-6-planting-calendar.md](stage-6-planting-calendar.md) | Partially functional |
| 7 | Growth and monitoring | [stage-7-growth-and-monitoring.md](stage-7-growth-and-monitoring.md) | Partially functional |
| 8 | Harvest timing: right, too early, too late | [stage-8-harvest-timing.md](stage-8-harvest-timing.md) | Partially functional |
| 9 | Harvest execution and quality grading | [stage-9-harvest-execution-and-quality.md](stage-9-harvest-execution-and-quality.md) | Partially functional |
| 10 | Sale economics by quality grade | [stage-10-sale-economics-by-grade.md](stage-10-sale-economics-by-grade.md) | Fully functional |
| 11 | Storage: ideal conditions, rot by condition, spoilage-to-price | [stage-11-storage-and-spoilage.md](stage-11-storage-and-spoilage.md) | Fully functional |
| 12 | Unsellable and failed output | [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) | Partially functional |
| 13 | Profit, invariants and repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Not verifiable |

## Cross-cutting references

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — what was verified, source-first method, evidence labels, and what was explicitly not run.

No source, test, catalog, configuration, or `lat.md/` file was modified by this audit.
