# Stage 5 — Harvest and storage

Harvest → grade/moisture/dockage → inventory → drying/storage is the best-instrumented part of the crop engine, and a harvested lot is real state. The v1 "settlement quality is book-only" and "incomplete grade table" defects are **FIXED**: settled value now reaches cash in `sell_spot`, and the grade table covers every emitted grade. Two residual issues remain: drying does not regrade a lot, and `dryGrainLot`'s output is not automatically routed into a sale by the built-in scripted driver.

## Intended behaviour (design)

- Yield is potential reduced by stresses, and harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`lat.md/crops#Yield and harvest`).
- Harvest grade and moisture come from `src/farmbench/engine/harvest.ts#harvestGrade`, `#drydownMoisture`, `#moistureDiscountCents`; lots are created by `#harvestToInventory` (`lat.md/crops#Yield and harvest`).
- Quality and grade settle into cash: sale paths resolve a lot's settled value and apply a grade table that covers emitted grades (`lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/enterprise-economics#Chains and sale paths`, `lat.md/marketing-channels#Elevator and freight`).
- Drying capacity, bin prep, spoilage, and wet-holding clocks are bounded (`lat.md/crop-operations#Hauling and storage`).

## What works now (verified, seed 1 / source)

- `harvest_field` creates a work order (`src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`) and `applyHarvestCompletion` settles it (`src/farmbench/engine/crop-completion.ts`). **Harvest-yield fix verified:** biological yield is computed from `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` at `crop-completion.ts:677-679`, not the old drifting accumulator (`agent-readiness/implementation-status.md` Second pass). Harvest nutrient export is capped by the available soil pool (`src/farmbench/engine/crop-nutrients.ts:190-196,289-297`).
- **F-08 FIXED — settlement value reaches cash.** `sell_spot` computes `settledLotPriceCents` from the lot's `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, and grade (`src/farmbench/tools/registry/markets.ts:430-463`), then passes the resulting `effectivePrice` to `sellSpotLot`/`sellSpot` (`:508-524`). Caller-supplied prices cannot mint revenue; this is the Wave-B premium fix (`lat.md/enterprise-economics#Chains and sale paths`, `tests/unit/tools/wave-b-premiums.test.ts`).
- **F-09 FIXED — grade table is complete with a safe default.** `GRADE_DISCOUNTS` in `src/farmbench/engine/market-sale-paths.ts:21-36` now covers `US No. 1/2/3`, `grade_1`, `malting`, `A`, `high moisture`, `light test weight`, `feed`, `B`, `C`, `smoke_damaged`, `processing`, `sample`; unknown grades default to a 5% haircut (`DEFAULT_GRADE_DISCOUNT = 0.05`, `:38-43`) instead of `?? 0`. `settle_elevator` and specialty paths use the same rate-based path (`lat.md/marketing-channels#Elevator and freight`).
- Quality clamps in `src/farmbench/engine/agronomy.ts:854` (`Math.max(0, Math.min(1, physicalQualityRaw))`) and phenology close the old `RangeError` crash (`agent-readiness/implementation-status.md` Third pass).
- `store_grain`, `manage_storage` (`dry_batch`), `store_root_crop`, `manage_harvest` are registered and functional (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`). Bin prep, spoilage, dryer capacity, and aeration are modelled (`src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`).

## What is broken or missing now

- **N-02 (Medium, still-open): drying does not regrade.** `src/farmbench/engine/drying.ts#dryGrainLot:217-243` updates `quantity`, `moisturePct`, and `valueCents` but spreads `...lot`, copying the stale `grade` (e.g. `high moisture`) unchanged after the lot is dried to safe moisture. Combined with the extended grade table, a correctly dried lot can still price as wet grain on sale.
- **N-01 (High, still-open): the reference driver never dries or hauls.** Current `src/farmbench/runner/scripted.ts` has no `manage_storage`/`dry_batch` call and passes no `scheduleHaul` to `sell_spot` (`:551-554`). Seed 1 reports `rejectedCropLots: 1` (`choresRejected` maps to `rejectedCropLots` at `src/farmbench/runner/lifecycle-drivers.ts:651-668`), i.e. the harvested grain is rejected at spot. This contradicts the "grain sale dry+haul fixed" claim in `agent-readiness/implementation-status.md` (F2 partial) and means the shipped driver books no crop revenue.
- **F-10 (High, still-open): moisture rejection is not actionable.** `ELEVATOR_REJECTED` data (`src/farmbench/tools/registry/markets.ts:356-364`) reports `moisturePct` and `severeMoistureGatePct` but omits `enablingTool:'manage_storage'` / `action:'dry_batch'`. Catalog corn harvest moisture is 20-28% while the severe gate is 22%, so a naive `sell_spot` fails without a recovery hint.
- **F-18 (Low, still-open; hygiene):** dead/duplicate helpers (`drying.ts` aliases `dryGrainBatch`/`dryBatch` at `:252-254`; duplicate `gradeDiscountCents` at `elevator.ts:267` and `market-sale-paths.ts:56`) obscure the single live path. No functional block.

## Exact fixes

1. **N-02** — In `src/farmbench/engine/drying.ts#dryGrainLot` (`:238-243`), recompute `grade` from the final `moisturePct` (e.g. demote `high moisture` to `US No. 2`/`US No. 3` once below the drying gate) instead of spreading the old grade. Add a test that a dried lot sells for at least as much as a clean lot of the same crop.
2. **N-01** — In `src/farmbench/runner/scripted.ts` sale block (`:542-561`), before `sell_spot`, dry any `bu` lot whose `moisturePct` exceeds the severe gate via `manage_storage({action:'dry_batch',lotId,structureId,targetMoisturePct})`, and pass `scheduleHaul:true` in the evening. Re-run `bun run reference:check` and confirm `rejectedCropLots:0` and non-zero `crop_sales` ledger balance in all three reference seeds.
3. **F-10** — Add `enablingTool`/`action` hints to `ELEVATOR_REJECTED` data (stage 2 fix).
4. **F-18** — Remove dead aliases after confirming no external consumers (API manifest/public barrels).

## Evidence

Source verification at `crop-completion.ts:677-679`, `market-sale-paths.ts:21-43`, `markets.ts:430-463`, `drying.ts:217-254`; dispatcher probe `/tmp/opencode/probe-crops-profit.ts` reporting `rejectedCropLots: 1` for `scripted_farm_year` seed 1; `docs/reference/scripted-year-baseline.json:18-44`.
