# `sunflower_flowers` — FarmBench individual-entity readiness audit

Entity: `sunflower_flowers` ("Ornamental sunflowers (cut stems)") — the distinct cut-flower enterprise, **not** the oilseed `sunflower`.
Prompt: `prompts/plan-prompt/crops-17-ornamental-sunflower.md`.
Mode: source-first static audit of the current codebase. All deliverables are in this folder only.

## Persona / configuration record

| Field | Value | Status |
|---|---|---|
| Seed | `1` | declared; runtime dispatcher **not re-probed** |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) | source-verified |
| Opening scenario | canonical `standard` difficulty opening | source-verified |
| Horizon | 365 days / 4 phases (1,460 ticks) | source-verified |

No `bun test`, check chain, live provider or fixed-seed dispatcher probe was run (operator forbids tests; no probe authorization). Static source-derived arithmetic only; no claim of runtime success is made.

## Overall verdict

**Partially functional.**

- **Technical support:** the complete ornamental-sunflower loop is present and source-verified end to end — a distinct catalog id and bunch unit, seed/plug SKUs, stem-basis nutrient removal, a Celsius bloom cut window with a bloom-stage gate, a crop-scoped `cut_flowers` cutter + hired crew, integer bunch lots with persisted florist grades, a buildable bunch-denominated cooler with nightly vase-life decay, grade-adjusted bunch settlement at every outlet, paid cull disposal, and tick/year-durable cut/grade/sale state. No alias routes the crop through oilseed bushel, test-weight, self-heating or crush logic. Several advertised mechanics are partial (see findings), so the entity is not rated Fully functional.
- **Economic viability:** **not established**. No fixed-seed season was replayed; revenue/cost/profit figures are catalog-provisional (`estimate`/`low`) and the dedicated florist-demand outlet is capacity-limited. Reference or one-seed profitability is not claimed.

## Severity counts

Critical 0 · High 0 · Medium 4 · Low 4 · Informational 1 (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage index (section 3) — one document per stage

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity/catalog distinct from oilseed | fully functional | [stage-01-identity.md](stage-01-identity.md) |
| 2 | Site and soil | fully functional | [stage-02-site-soil.md](stage-02-site-soil.md) |
| 3 | Nutrition (stem/bunch basis) | fully functional | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather, pollination, bloom gate | partially functional | [stage-04-weather-pollination.md](stage-04-weather-pollination.md) |
| 5 | Management practices | fully functional | [stage-05-management.md](stage-05-management.md) |
| 6 | Planting calendar | fully functional | [stage-06-calendar.md](stage-06-calendar.md) |
| 7 | Growth and monitoring | partially functional | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) |
| 8 | Cut timing | partially functional | [stage-08-cut-timing.md](stage-08-cut-timing.md) |
| 9 | Cut execution, units, quality | fully functional | [stage-09-cut-execution.md](stage-09-cut-execution.md) |
| 10 | Sale economics by grade | partially functional | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11 | Cold chain | partially functional | [stage-11-cold-chain.md](stage-11-cold-chain.md) |
| 12 | Unsellable / failed output | fully functional | [stage-12-unsellable.md](stage-12-unsellable.md) |
| 13 | Profit, invariants, repeatability | not verifiable | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/sunflower_flowers.json`: 3 cuts, `flowering` maturity, base 6.7 °C, 720 °C·d per cut, 18,000 seeds/ac, 0.86 final-stand fraction, 5,400 bunch/ac ceiling, 900¢/bunch, N 95 lb/ac, `pollination_effect: fs25_boosted`.
- `src/farmbench/catalog/schemas.ts#CROP_IDS` / `#FLOWER_CROP_IDS`: both `sunflower` and `sunflower_flowers` present; flower set is exactly `cut_flowers` + `sunflower_flowers`.
- `src/farmbench/engine/flower-contract.ts`: bunch unit, `florist_a/b/c/cull`, `flowerHarvestReady` bloom gate, net weight 1.2 lb/bunch and 8 stems/bunch for `sunflower_flowers`.
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`: `sunflower`, `dry_bean`, `sunflower_flowers`, `cut_flowers` → `sclerotinia`.
- `src/farmbench/engine/bees.ts#CROP_POLLINATION`: `sunflower_flowers` → `fs25_boosted` (0.5) sensitivity, 0.5 hives/ac.
