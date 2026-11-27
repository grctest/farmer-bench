# Cut flowers (cut_flowers) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the prompt's central premise is STALE. `cut_flowers` exists in current source (CROP_IDS has 17 ids), carries a flower catalog row with four June-September cuts, per-cut Celsius GDD, `bunch/ac` yield and `bunch` price, a load-time `assertFlowerCropContract`, a crop-scoped `flower_cutter`, a dedicated `applyFlowerHarvestCompletion` that mints bunch lots, and a flower branch in nightly `advanceStoredCropQuality`. Gaps: no dedicated cooler capacity in bunches; display name differs from the prompt.

**Economic viability:** not established. 12,000 bunch/ac x 650c/bunch is a catalog reference with estimate/low provenance. Grade a/b/c/cull discounts and cold-chain decay move persisted lot value in source, but no fixed-seed season was run.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-cf', ruleset standard, empty well-drained field, horizon 365 days with four cut cycles. Findings were formed source-first; the prompt's 'does not exist' premise was checked against `CROP_IDS` and catalog JSON and rejected as historical.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil | Partially functional | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) |
| 3 | Nutrition across four cuts | Fully functional (source) | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather, Celsius GDD and flowering gate | Fully functional (source) | [stage-04-weather-gdd-flowering.md](stage-04-weather-gdd-flowering.md) |
| 5 | Management practices | Fully functional (source) | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar | Partially functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth, monitoring and four-cut stand | Fully functional (source) | [stage-07-growth-monitoring-four-cut-stand.md](stage-07-growth-monitoring-four-cut-stand.md) |
| 8 | Harvest timing | Fully functional (source) | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution, bunch units and grading | Fully functional (source) | [stage-09-harvest-execution-bunch-grading.md](stage-09-harvest-execution-bunch-grading.md) |
| 10 | Sale economics by florist grade | Fully functional (source) | [stage-10-sale-economics-by-grade.md](stage-10-sale-economics-by-grade.md) |
| 11 | Cold chain and decay-to-price | Partially functional | [stage-11-cold-chain-decay-price.md](stage-11-cold-chain-decay-price.md) |
| 12 | Unsellable and failed output | Partially functional | [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) |
| 13 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| CF-01 | High | Prompt premise 'cut_flowers does not exist' is stale |
| CF-02 | Medium | Display name and published magnitudes differ from the prompt |
| CF-03 | Medium | No cooler asset with bunch capacity; decay is lot-local |

## Scope and limits

Scope is cut_flowers plus its seed/plug SKU, flower cutter, cutting crew, cooler, grader and florist buyer. Oilseed sunflower, bees, orchard, greenhouse and processing are excluded.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
