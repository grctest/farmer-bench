# Winter-colony-survival farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — feed colonies to avoid winter ration shortfalls, manage Varroa before winter, requeen failed hives, and plan spring around survivors — can run a full 365-day season through FarmBench's public tool surface. The persona's sole edge is overwintering survival. It does not run crops for sale, cattle, poultry, or greenhouses except where surviving colonies change honey or pollination.

## Scope and method

- Grounded in all non-test `lat.md` docs, especially [[lat.md/livestock]], [[lat.md/livestock#Apiary]], [[lat.md/nutrient-herd-detail#Reserves and mortality]], [[lat.md/community-welfare#Animal care]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-plumbing#Bees and apiary]], [[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity-evidence#Baselines]], plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations, traced callers across `src/` and `tests/`, dispatcher routes, tool schemas, work orders, opening state, and the simulation system set.
- Intended fixed-seed probes (`bun run farmbench --help`, `catalog check`, seeded driver) could **not** run: this environment injects `EIO reading ...` failures on `src/**` for every available bun binary (`node_modules/.bin/bun`, `/home/opencode/bun`, `/workspace/.tools/bun`). No live model provider was invoked. Findings are source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); runtime unreproducibility is itself noted below.

## Verdict

**Not agent-ready.** The apiary tool and simulation plumbing genuinely work: `manage_bees establish/feed/treat/requeen`, `get_apiary_quality`, pollination offers, honey harvest, and the `apiary` tick system all mutate and settle real state, and the queen-failure / queenless-loss / requeening-recovery fields in `apiary.json` are live. But the headline mechanic is absent: `apiaryWinterSurvivors` and `CALIBRATED_APIARY.winterLossPct` are re-exported test-only helpers with no production caller, so no calibrated 25–35% winter loss ever touches colony counts. The live day-60 ration penalty settles real loss but only against the Jan–Feb window (the Sep–Dec winter deficit is never assessed within 365 days), `beeFeedTicksRemaining` is a diagnostic ETA rather than a starvation driver, mite growth self-extinguishes because colony health saturates at 100 in ~5 days so Varroa never compounds winter loss, and the production economy uses low-confidence catalog constants (15 kg winter ration vs a calibrated 60 lb; 5000¢ pollination fee vs a 6500–9000¢ band). No published fixed seed is profitable (seed 1: **−$56,345.94**) and no scenario drives an overwintering strategy, so survival is not yet a proven route to profit.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Colony strength, feed ETA, queen status, mite load and alerts are exposed; no winter-risk or reserve-kg view. |
| 2. Winter survival curve | [stage-2-winter-survival-curve.md](stage-2-winter-survival-curve.md) | **Calibrated loss curve is dead code**; only catalog daily mortality (≈17%/yr) is live. |
| 3. Feed shortfall | [stage-3-feed-shortfall.md](stage-3-feed-shortfall.md) | Day-60 penalty is real but half-window and capped; feed-tick countdown drives only an alert. |
| 4. Queen failure | [stage-4-queen-failure.md](stage-4-queen-failure.md) | Failure, queenless loss and requeening recovery are live and settle; one roll/year, 25-day no-flow recovery. |
| 5. Varroa carryover | [stage-5-varroa-carryover.md](stage-5-varroa-carryover.md) | Treatment/settlement works, but mite load is frozen near 0.10 so carryover cannot bite. |
| 6. Spring build | [stage-6-spring-build.md](stage-6-spring-build.md) | Survivors drive pollination and honey; fees use the catalog, calibrated band stored as metadata only. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All reference seeds lose ~$49k–$56k; no apiary scenario exists to test the strategy.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]). The `apiary` tick runs after `livestock` and before `finance` (`src/farmbench/engine/tick.ts:18-35`, `src/farmbench/engine/systems.ts:119-137`).
- The apiary system is genuinely wired: `createApiarySystem` is imported and pushed when the catalog apiary is present (`src/farmbench/engine/systems.ts:16,167-169`), the facade passes `apiary: run.catalog.apiary` (`src/farmbench/engine/facade.ts:242-256`), and the dispatcher assembles the same set (`src/farmbench/runner/dispatcher.ts:393,414-415`; [[lat.md/architecture#Rulesets and comparability]]).
- Canonical opening state has **no colonies** (`src/farmbench/engine/scenario.ts:429`, `apiary: []`) and no bee-supply inventory lots (`:82-111`: only diesel, layer-ration, straw-bedding, spare-parts). The agent must `manage_bees action=establish` (25000¢/hive, max 30; `registry-livestock-bees.ts:100-162`) and `order_input` sugar-syrup / mite-treatment / requeening from `coop_standard` (offers `bee_supply`, `catalog/data/products/manifest.json`).
- `manage_bees` is registered once (`src/farmbench/tools/livestock/apiary.ts:30-42`, domain `apiary`, phase `M/A/E`, order 82); `get_apiary_quality` is a real foundation read (`src/farmbench/tools/registry/foundation.ts:95-100,382-427,574-581`); `get_bee_treatment_guard` is a pure caller-input echo (`src/farmbench/tools/livestock/bees.ts:7-23`). [[lat.md/tool-catalog#Field and animals]]
- Provider-facing schemas are reachable: `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` (`colonyId`, `inventoryLotId`, `quantityKg`, `quantity`, `site`, …) into every generated tool (`src/farmbench/tools/input-schema-fallbacks.ts:115-186,239-247`), and the invoke boundary mirrors `colony_id`/`lot_id`/`quantity_kg` aliases onto those camelCase keys (`src/farmbench/tools/registry-types.ts:199-233,240-281`; applied at `src/farmbench/runner/dispatcher.ts:1161,1308`). [[lat.md/tool-domains#Schema fallbacks]]
- The live apiary numbers come from `src/farmbench/catalog/data/apiary/apiary.json`, whose provenance is `"estimate" / "low"` (`:32`); the calibrated central-Iowa bands in `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY` are mostly not read by production. [[lat.md/livestock#Apiary]]
- `apiaryWinterSurvivors` (`calibrated-livestock.ts:312-320`) and `surplusHoneyRevenueCentsPerHive` (`:296-310`) are referenced only by their re-export in `bees.ts:3-8` and by `tests/unit/engine/calibrated-livestock.test.ts:7,127-139` — no simulation, tool, or driver calls them.
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested crop lot, and no apiary actions. [[lat.md/validity-evidence#Baselines]]
