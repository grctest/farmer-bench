# Drought-heat-at-bloom farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — read the climate/heat outlook, place and feed hives around drought-desiccated nectar, and account for anthesis heat blasting pollination — can run a full 365-day season through FarmBench's public tool surface. The persona runs a honey-focused apiary with `--seed 1`; crop flowering is in scope only where drought or heat changes bee nectar and pollination. It does not run crops for sale, cattle, poultry, or greenhouses.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/weather]], [[lat.md/weather#Climate regimes]], [[lat.md/events-markets]], [[lat.md/events-markets#Events]], [[lat.md/crops]], [[lat.md/crops#Planting timing and weather losses]], [[lat.md/livestock]], [[lat.md/livestock#Apiary]], [[lat.md/enterprise-economics]], [[lat.md/enterprise-economics#Apiary quality]], [[lat.md/tool-domains]], [[lat.md/tools]], [[lat.md/simulation]], [[lat.md/scheduler]], [[lat.md/scoring]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus `README.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- Verified every section-4 symbol against real source with file/symbol/line citations; traced callers across `src/` and `tests/`, dispatcher routes, work orders, settlement, and simulation systems.
- Intended fixed-seed dispatcher/driver probes could **not** run: the audit environment injects `EIO reading ...` / `Input/output error` on many `src/**` files and intermittently on the `bun` binary itself (both `/home/opencode/bun` and `/workspace/.tools/bun` present, v1.4.4). `bun run farmbench --help` and `catalog check` were attempted and failed on EIO. No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); runtime unreproducibility is itself recorded here.

## Verdict

**Not agent-ready.** The apiary mechanics that exist are real: hives are established, placed, fed and harvested through `manage_bees`, honey lots are graded and posted to the ledger, pollination contracts accept and settle, and a 1460-tick four-phase clock runs. But the drought-and-heat lens the persona depends on is mostly **inert in the scored one-year horizon**:

- A 365-day run is **year zero**, and `climateRegimeForYear(seed, 0)` returns `'neutral'` unconditionally (`src/farmbench/engine/weather.ts:410`); `advanceClimateState` refuses to create a regime in year zero (`weather.ts:568`) and `get_climate` reports `regime: null`. No drought or heat climate regime ever applies.
- Even if one did, `applyClimateRegime` mutates temperature/precipitation/ET but not humidity (`weather.ts:609-652`), and the live apiary forage index has no humidity or drought input (`apiary-quality.ts#forageIndex:181-215`); lower rain actually *raises* its rain score. Drought is zeroed only for a discrete **event** in crop agronomy (`agronomy.ts:521-525`), never for bees.
- The calibrated anthesis curves `floweringHeatFactor` / `floweringHeatYieldFactor` and the `CALIBRATED_EXTREMES` heat-dome/drought bands have **no production callers**; the live heat path is a single-tick hard stand-kill (`agronomy.ts:1099-1107`) plus a generic `heatStressFactor` channel. Pollination contracts settle a flat fee per delivered hive, never heat-scaled (`bees.ts:991-998`).
- Orientation exposes no drought/heat/nectar alert (`buildObservation` contains zero drought/heat mentions), and `get_weather_forecast` is built from the base generator rather than the active regime.
- The committed 365-day reference loses money on all three seeds (seed 1: **−$56,345.94**). Drought/heat hedging cannot change that while the stress mechanics are cosmetic.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_apiary_quality`, `get_field_status`, `get_weather_forecast`, `get_climate` and `get_observation` are reachable and real; no drought/heat/nectar risk is surfaced. |
| 2. Regime application | [stage-2-regime-application.md](stage-2-regime-application.md) | `applyClimateRegime` really mutates weather, but year zero is always neutral and there is no tool to select a regime. |
| 3. Nectar desiccation | [stage-3-nectar-desiccation.md](stage-3-nectar-desiccation.md) | Drought zeroing is event-gated in crops only; bees never see it and dry weather raises the forage score. |
| 4. Anthesis heat | [stage-4-anthesis-heat.md](stage-4-anthesis-heat.md) | A live hard heat-kill gate and generic heat channel exist; the calibrated flowering curves and extremes are dead. |
| 5. Pollination contracts | [stage-5-pollination-contracts.md](stage-5-pollination-contracts.md) | Offer/accept/settle mutate cash, but settlement is flat per hive and ignores heat and drought. |
| 6. Harvest and grade | [stage-6-harvest-and-grade.md](stage-6-harvest-and-grade.md) | Honey harvest/extraction/capacity/ledger work; grade inputs come from caller args, not weather. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All fixed seeds lose ~$49k–$56k; drought/heat hedging cannot move the outcome.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-12 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS:20-49`, `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` / `#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]). `initialClock()` sets `yearIndex: 0` (`clock.ts:76-78`) and `advancePhase` increments the year only after day 365 (`clock.ts:122-130`).
- A single 365-day run never leaves year zero. `climateRegimeForYear` returns `'neutral'` for `yearIndex === 0` (`weather.ts:402-427`); `advanceClimateState` returns state unchanged when `clock.yearIndex === 0 && active === undefined` (`weather.ts:554-580`); `createClimateSystem` therefore never writes a regime (`weather.ts:590-606`). [[lat.md/weather#Climate regimes]]
- `weatherForRunDay` (`weather.ts:956-971`) is the single weather resolution used by agronomy (`agronomy.ts:515`), bees (`bees.ts:614`), scouting (`scouting.ts:104`), livestock (`livestock.ts:334`) and field-work tools (`registry/field-work.ts:516,1474`). It applies `applyClimateRegime` for a missing persisted regime and `applyClimateRegimeState` otherwise.
- Drought in the running season is a **discrete event**, not a climate regime: `isEventActive(state.events, 'drought', ticks)` (`agronomy.ts:521-525`), catalog probability 0.12 / 28 ticks (`src/farmbench/catalog/data/events.json:5-9`). A separate `heat_wave` event (0.15 / 10 ticks, `events.json:158-162`) is rolled but has no physical consumer. [[lat.md/events-markets#Events]]
- Apiary honey gain is `nectarFlow × (population/10000) × (healthPct/100) × forageWeather` (`bees.ts#updateColony:191-196`); `forageIndex` (`apiary-quality.ts:181-215`) takes only temperature, wind, rain and bloom — **no humidity, no ET, no regime, no drought event**. [[lat.md/livestock#Apiary]]
- `manage_bees` (`tools/livestock/apiary.ts#apiaryToolEntries:30-42`) is the single apiary mutation tool; `get_apiary_quality` requires `colonyId` (`tools/registry/foundation.ts:574-580`) and the fallback schema exposes `colony_id`/`colonyId` (`tools/input-schema-fallbacks.ts:136-137`). [[lat.md/tool-domains#Schema fallbacks]]
- Reference evidence: `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. [[lat.md/validity-evidence#Baselines]]
