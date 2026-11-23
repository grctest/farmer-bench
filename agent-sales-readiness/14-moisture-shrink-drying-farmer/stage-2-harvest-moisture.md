# Stage 2 — Harvest moisture

The agent needs harvest moisture to have been measured from field conditions, written onto the graded lot, and be observable before sale. That loop **is** live, but through a different function than the docs claim: `estimateFieldHarvestMoisturePct` / `estimateFieldHarvestMoistureWithHumidityPct` (`harvest-moisture.ts`) feed harvest loss, grade and lot moisture, while the published `drydownMoisture` (`harvest.ts`) is never called by production code.

## What works

- Harvest settlement computes moisture from the maturity profile plus the weather history: `estimateHarvestMoisture` in `src/farmbench/engine/crop-completion.ts:395-417` selects the humidity-aware estimator `estimateFieldHarvestMoistureWithHumidityPct` when every day carries RH, otherwise `estimateFieldHarvestMoisturePct` (`src/farmbench/engine/harvest-moisture.ts:24-48,130-168`). The inputs are catalog-driven — maturity moisture, field drydown rate, rewet per mm (`crop-completion.ts:397-416`) — so rain rewets standing grain and warm rainless days dry it (`harvest-moisture.ts:29-47`). [[lat.md/marketing-channels#Elevator and freight]]
- The result is consumed, not printed: it drives `moistureCoupledHarvestLossPct` (`crop-completion.ts:819-830`, helper at `harvest-moisture.ts:226-255`), soybean shatter (`:831-839`), malting moisture (`:927-934`), and is written to the lot as `moisturePct` (`:1087`) with a moisture-derived fallback grade via `harvestGrade` (`:1096-1101`, defined at `src/farmbench/engine/harvest.ts:80-98`). [[lat.md/crops#Yield and harvest]]
- `harvestGrade` itself is live as that fallback and in the zoned path (`src/farmbench/engine/crop-zones.ts:843`); `harvestToInventory` is live and re-exported publicly (`harvest.ts:333-378`, `src/farmbench/public/engine-production.ts:10`).
- The lot is observable through `get_inventory` (`tools/registry/observe.ts:333-357`); the harvest report is carried on the lot (`crop-completion.ts:1105+`) so the agent can reconcile field conditions against the money later.

## What is broken or missing for an AI agent

- **`drydownMoisture` is dead.** `src/farmbench/engine/harvest.ts:56-77` has zero callers in `src/`; only `tests/unit/engine/harvest.test.ts:5,14-16,54,61` and `tests/property/engine/harvest.test.ts:6,22,27,67` import it, and no public barrel re-exports it (`public/engine-production.ts:5-10`). Its linear `initial − days × rate` model with an 8% floor is therefore *not* the field-drydown model an agent would price; the live estimator stops drying on rainy days and caps rewetting at 35%. [[lat.md/crops#Yield and harvest]] explicitly names `drydownMoisture` as the source of harvest moisture — that sentence describes dead code.
- **The agent cannot observe the estimator's inputs or output before harvest.** `FieldObservation` (`observe.ts:173-187`) has no `maturityMoisturePct`, `forecastHarvestMoisturePct`, `fieldDrydownRate` or `rewetPctPerMm`. Only after the harvest work order settles does `get_inventory` reveal the lot moisture; there is no pre-harvest moisture decision surface for "sell standing vs wait for drydown."
- **Drydown is provisional, not calibrated for the sale decision.** The live estimator uses neutral VPD on rainless days (`harvest-moisture.ts:36-39`); the humidity-aware variant exists (`:130-168`) and is selected when RH is present, but no tool exposes a "projected moisture at day X" quote to the agent, so the dry-versus-wet timing choice must be made blind.
- The `harvestGrade` fallback at `crop-completion.ts:1098-1101` uses a provisional test weight of `54 + 6 × quality` (`:1100`), while the doc `[[lat.md/crops#Yield and harvest]]` treats grade as a settled outcome; the comment at `:1088-1089` confirms per-crop calibrated test-weight curves are still open.

## How to fix

- Either route `drydownMoisture` through a real caller (e.g. expose a `get_harvest_moisture_forecast` read tool that calls it for planning and echo the projection on the harvest result), or delete it and correct [[lat.md/crops#Yield and harvest]] to name `estimateFieldHarvestMoisturePct` as the live source. Do not keep publishing a helper whose only callers are unit tests.
- Add `projectedHarvestMoisturePct`, `fieldDrydownRatePctPerDay`, `rewetPctPerMm` and `safeStorageMoisturePct` to `FieldObservation` (`observe.ts:173-187`) and populate them in `buildObservation` (`:672-706`) from the same catalog profile and recent weather used by `estimateHarvestMoisture`.
- Add a `get_harvest_moisture_forecast` read tool that returns the estimator's per-day trajectory and the resulting `grade` / `high moisture` flag, with `enablingTool: 'manage_storage'` for `dry_batch`, so the agent can make the dry-versus-wet call before harvest.

## Evidence

Source-verified caller traces: `src/farmbench/engine/harvest.ts:56-77,80-98,333-378`; `src/farmbench/engine/harvest-moisture.ts:24-48,130-168,226-255`; `src/farmbench/engine/crop-completion.ts:395-417,819-839,927-934,1077-1104`; `src/farmbench/engine/crop-zones.ts:843`; `src/farmbench/public/engine-production.ts:5-10`; `tests/unit/engine/harvest.test.ts:5,14-16,54,61`; `tests/property/engine/harvest.test.ts:6,22,27,67`. [[lat.md/crops#Yield and harvest]] [[lat.md/marketing-channels#Elevator and freight]]. Seed-1 dispatcher probe unavailable for the scripted driver (see README).
