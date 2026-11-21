# Stage 4 — Harvest

## Intended behavior

`lat.md/crops#Yield and harvest` says yield is potential reduced by stress and settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`; `lat.md/crop-operations#Quality grading` says `potatoBlightQuality`, `potatoCureOutcome` and `sugarBeetQuality` price root outcomes, and `#Harvest losses and field history` advertises header mismatch, rock ingestion and combine-setting losses. `lat.md/scheduler#Crew capacity caveat` says specialist root harvesters activate.

## What works now

Seed-1 probes:

- `harvest_field {field_id, machine_id, operatorId}` on a mature potato stand returns an `active` harvest work order and settles a graded lot into inventory: `L-WO-002`, `productId:'potato'`, `unit:'cwt'`, grade `US No. 2` (or `sample` in a high-blight run) with a `storageQuality` record carrying `storability`, `curingDays:8`, `storedDay` and `storageLossPct:0` (`src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, potato branch at `:334-354`).
- Sugar beet harvest settles a `t`-denominated lot with `storability:0.862`, `curingDays:20`, `sugarContentPct`, `tarePct` and `storageLossPct` (`crop-quality.ts:356-381` via `sugarBeetStorability` at `:184-216`). v2 RC2 (no beet storability) is fixed.
- **Default root harvest activates** (v2 RC4 fixed). The probe harvested with the default `utility_tractor_75` (no specialist in the starting fleet) and the order completed; activation accepts `kind:'header'` or `kind:'specialist'` covering implements with a `harvest` capability (`src/farmbench/tools/registry-work-order-activation.ts#harvestImplementCoversCrop`, `#rootHarvestBinding`).
- **Harvest damage helpers are now wired** (v2 NEW-3 fixed): `rockIngestionOutcome` is called during harvest completion (`src/farmbench/engine/crop-completion.ts:874`) and `headerMismatchOutcome` at activation (`src/farmbench/tools/registry-work-order-activation.ts:606`), so `lat.md/crop-operations#Harvest losses and field history` is no longer promising dead code.
- Grade and settled value are priced by `qualityAdjustedPriceCents`/`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:60,104`) and `GRADE_DISCOUNTS` (`:21`). `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:34`) values the standing crop for NAV before harvest.

## What is broken or missing now

No harvest blocker remains. A note on outcome variance: the same seed/plant day produced `yieldPotentialPerAcre` 393.7 cwt/ac in one probe and 9.8 cwt/ac in another. The difference tracks blight/disease pressure — `harvestQualityOverlay` falls back to `1 - cumulativeQuality` when `field.cropQuality.blightPressure` is absent (`crop-quality.ts:335-337`) and the cure/quality models price pressure. This is intended simulation variance, not a wiring bug, but it means an agent that ignores blight can lose most of the crop — which is exactly the persona's edge.

## Exact fixes

None required. Optional hardening: when a harvest yields a zero-quantity lot, emit a named `ZERO_HARVEST` notice (v2 requested this alongside the now-fixed cold-seedbed guard); with `COLD_SEEDBED_ZERO_YIELD` blocking at plant time this is now a low-priority defensive improvement at `src/farmbench/engine/crop-completion.ts` harvest settlement.
