# Verification - honey bees

## Method

Source-first audit of the current working tree under `/workspace/farmer-bench`. Findings were formed from `src/` and the catalogs before any prior `agent-readiness*/` or `code-quality*/` report was consulted. `lat.md/` sections were read for design intent (`livestock`, `livestock-systems`, `catalog*`, `persistence*`, `state-seams`, `crops`, `weather`, `environmental-systems`, `scheduler`, `machinery-labor`, `marketing-channels`, `events-markets`, `finance*`, `compliance-trade`, `tool-*`, `enterprise-economics`, `scoring`, `invariants`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Evidence classes used

- **source-verified** - read directly in the current source/catalog; this is the class of every material claim in this audit.
- **committed-artifact** - not used as proof of current behaviour.
- **runtime-probed** - none.
- **historical** - prior audit text only, never used to establish status.

## Recorded run configuration

No run was executed. If one is executed later, record: seed 1, ruleset `realism_v1`, opening scenario with an apiary, horizon 365 days. No dispatcher probe was authorised, so every execution claim above is source-derived and marked "not re-probed".

## What was traced

- Registry: one `manage_bees` entry (`apiary.ts#apiaryToolEntries`) and one `get_bee_treatment_guard` entry (`bees.ts#beesToolEntries`); `invokeApiaryTool` routing; `availableToolsForState` has no apiary predicate/prerequisite on these tools.
- Engine: `bees.ts` (`updateColony`, `createApiarySystem`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `hiveMoveStress`, `pollinationFactor`, `effectiveHives`, `rentedHivesForField`, `forageWeatherFactor`, `apiaryBloomActive`, `disposeColony`, `sellHiveColony`), `apiary-quality.ts`, `apiary-gates.ts`, `bees-winter-storage.ts`, `apiary-booking-fee.ts`.
- Tools: `registry-livestock-bees.ts`, `registry-livestock-bees-actions.ts`, `registry-livestock-bees-storage.ts`, `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts`, `registry-apiary-contracts.ts`, `livestock.ts`, `registry-livestock-sales.ts`.
- Seams: `agronomy.ts`/`agronomy-field-weather.ts`/`phenology.ts` (pollination), `food-safety.ts` (sale hold), `scoring.ts` (NAV), `state/invariants*.ts`, `observe-views.ts`, `active-domains.ts`, `systems.ts`, `tick.ts`, `core/calendar.ts`, `labor-system.ts`, `predation.ts`, `care.ts`.
- Caller checks: `lastSplitTick`, `splitRecoveryUntilTick`, `deriveSplitReady`, `pollination_fee_cents_per_colony`, `lastWaterActionId`, `springSurvivors`, `pollinationFactor`, `effectiveHives`, `forageWeatherFactor`, `driftExposureForPlacement`.

## Not re-probed

- No `bun test`, no full `bun run check`, no `lat check` chain.
- No app run, dispatcher probe, scheduler probe or live model provider.
- Weather draws, RNG rolls (queen failure, winter loss, drift) and the fixed-seed economics were not executed; the arithmetic in stage 13 is from catalog constants and the source formulas.

## Limitations

- Source-derived arithmetic can prove an impossibility (e.g. the bloom-window shift), but cannot prove a dispatcher path succeeds.
- The engine is large and shared; this audit focused on the honey-bee path and the seams it depends on. A helper that appears uncalled was searched across `src/farmbench`.
- The economic result is unestablished: no fixed-seed apiary year was run.
