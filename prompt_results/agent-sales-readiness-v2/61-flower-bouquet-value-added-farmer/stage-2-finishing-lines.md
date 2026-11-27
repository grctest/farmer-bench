# Stage 2 — Finishing lines

Intent: `PROCESSING_LINES` must be the real published yields/costs/prices/shelf lives in use, with a bouquet/wreath entry (`lat.md/crops#Crops and soil#Yield and harvest`, `lat.md/catalog-domains`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` (five attempts, seed 1). **Observed ledger delta:** none observable; all attempts blocked by injected `EIO` in CLI command modules. Source-verified below.

**Source symbols inspected:** `PROCESSING_LINES` (`engine/value-added-processing.ts:44-185`), `isProcessingLineId` (`:361-363`), `rawInputProductId` (`:236-244`), `rawLotQuantityKg` (`:252-274`), `MAX_PROCESSING_LINES` (`:277`), tool exposure `tools/registry/value-added-processing.ts:104`.

- Lines are `cheese` 60d, `butter` 45d, `canning` 365d, `freezing` 180d, `curing` 90d — **plus** `bouquet` (`:146-158`, 10d, input aliases `cut_flowers`/`sunflower_flowers`, 4,200c/kg), `wreath` (`:159-171`, 14d, 3,600c/kg) and `dried_flowers` (`:172-184`, 365d, 5,800c/kg). The suspected "no flower line" seam is closed.
- `rawLotQuantityKg` converts a `bunch` lot through `flowerBunchesToPounds` (`:261-271`), so a flower lot is bookable: `FLOWER_SALE_UNIT` with a flower crop id yields a positive kg quantity; a non-flower id yields 0 and `INVALID_QUANTITY`.
- `processValueAddedBatch` (`:578-814`) checks line ownership, duplicate lineage, input aliases, withdrawal, per-day kg capacity, labour/energy cash, provenance and the 24-batch cap, then debits the raw lot and mints `processed_<kind>` at `consumedValue + cost` (`:700-772`). Both bouquet and wreath lines are constructible on the live path.
- Labour/energy are real cash: `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` 25 (`:292`) is read at `:665-671`; the ledger posts an `inventory` debit/`cash` credit at `:729-748`.

**Finding:** the `salePriceCentsPerKg` register is a code literal with the file's own comment admitting the catalog has no `processed_*` rows (`:37-43`); a repo-wide scan of `src/farmbench/catalog` found zero `processed_*` records and no calibration band. Prices reach cash but are uncalibrated provisional numbers (F-02, Medium).

**Verdict:** `works` for line construction and cost posting; `advisory-only` price provenance (no catalog authority).

**Findings:** F-02 (uncalibrated register), F-06 (provisional prices without catalog rows).
