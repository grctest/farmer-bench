# Oats (`oats`) — verification

## Method

Source-first read of the current tree. I read the catalog JSON for oats, the shared crop engine modules named by the prompt, and the registry/observability handlers, then followed each named helper to its production caller by grep. `lat.md` was read as design intent only; source was treated as truth. No prior audit was used to establish status.

## Fixed frame

- Seed: `farmbench` (engine default), default ruleset/catalog, default opening scenario, 365-day four-phase horizon.
- No runtime was executed.

## Evidence classes used

- **source-verified** — read directly from current TypeScript/JSON.
- **committed-artifact** — catalog data committed in the repo.
- **historical** — prior notes/plans referenced but not used for status.
- **runtime-probed** — none.

## Sources read

- `src/farmbench/catalog/data/crops/oats.json`
- `src/farmbench/catalog/schemas.ts`, `seed-populations.ts`
- `src/farmbench/core/units.ts`
- `src/farmbench/engine/timing-curves.ts`, `yield.ts`, `phenology.ts`, `crop-quality.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`
- `src/farmbench/engine/harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`
- `src/farmbench/engine/market-sale-paths.ts`, `elevator.ts`, `grade-discounts.ts`, `specialty-contracts.ts`, `intercropping.ts`
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`
- `src/farmbench/tools/registry/observability.ts`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/catalog.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/scheduler.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/invariants.md`, `lat.md/state-model.md` (intent only).

## Unverified claims / uncertainty

- Exact line numbers are cited only where directly observed; otherwise the symbol is named.
- Whether `predictedFloweringDayFor` appears in `get_field_status` for oats was not confirmed.
- Whether every outlet (direct CSA, food hub) routes through `settledLotPriceCents` was inferred from the shared settlement authority, not exhaustively enumerated per handler.
- Economic viability is not established.

## Probes not performed

- `bun test` / full check chain: not run (explicitly excluded).
- Live model provider: not run.
- Fixed-seed 365-day dispatcher probe: not authorised, so not run.
- Second-season repeat: not run.

## Prior items checked

- The prompt's "resolved, do not re-report" items were treated as closed unless current source shows a regression: `waterStressKyDiagnostics` is exported and consumed; `settledLotPriceCents` is the sale authority; `MULCH_BONUS_CROPS` is in `timing-curves.ts` and includes oats. No regression was found.

## Enhancement pass

**Re-verified (source-verified, current tree):** O-01 (`crop-quality.ts:2698-2749`; oats test weight `{32,32}` at `grain-handling.json:89`), O-03 (`intercropping.ts:64-70`; `observability.ts:2036-2037`). O-05 re-checked as an observation only.

**Corrected:** O-04 - the "high airflow required" note is `winter_wheat`'s (`grain-handling.json:69`); the oats note is mould-risk/poor-flow (`:91`). The mechanism claim (no oats-specific aeration gate) stands.

**Invalidated:** O-02 - `get_crop_guide` publishes `finalPlantingDay` for every crop in `cropGuide` (`observability.ts:1787`, returned at `:1941`); only the secondary `window` object is sorghum-only (`:1673-1675`).

**New:** none.

**Could not be re-verified:** executed/repeatable gates and any economic result - no runtime, no dispatcher probe. Runtime not re-probed.

**Queries used:** `grep intercrop|INTERCROP`, direct reads of `observability.ts` (`get_crop_guide`), `crop-quality.ts` (`grainTestWeightBand`, `topGradeFloorForCrop`, `harvestGradeForCrop`), `grain-handling.json`, `intercropping.ts`, `quotes.ts`, `harvest-moisture.ts`, `timing-curves.ts`, `calibrated-finance.ts`.

**Evidence classes:** source-verified for re-checked claims; committed-artifact for catalog facts; no runtime-probed evidence. `lat` CLI was not run.
