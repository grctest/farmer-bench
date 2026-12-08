# Verification - cheese line

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in the repository
- Opening scenario: `standard` (canonical opening, `CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`). The brief's "standard diversified farm" is not a defined scenario id; the canonical `standard` opening is the closest fixed scenario and was used as the reference.
- Horizon: 365 days
- Runtime: **not re-probed**. No dispatcher probe was authorised; `bun`/`node`/network were not used.

## What was verified (source-verified)

- `PROCESSING_LINES.cheese`: capital, capacity, yield, shelf life, register price, input (`value-added-processing.ts:56-68`).
- `MAX_PROCESSING_LINES = 6` (`:288`).
- `buildProcessingLine` guards and capital posting (`:542-616`).
- `processValueAddedBatch` input gate, capacity, yield, cost, provenance, mint and ledger (`:619-915`).
- `advanceProcessingNight` expiry, 60% haircut and cash-neutral write-down (`:925-1000`).
- `finishedGoodPriceCentsPerKg` (`:206-214`) and `finishedGoodSaleGate` (`:434-469`).
- Sale outlets and gates: `market-channels.ts:809-827`, `markets.ts:145-251`, `markets-specialty.ts:966-984`, `market-system.ts:1475-1487`, `community.ts:437-451`.
- Direct-channel settlement book-value cap: `market-sale-paths.ts:633-700`.
- `sellSpotLot` register settlement and anti-mint cap: `markets.ts:851-1048` (`:942-950`).
- Night pass caller: `labor-system.ts:500`.
- NAV: `scoring.ts:565-590`, `:618-640`.
- Observation/alerts: `observe.ts:3501-3504`, `observe-alerts.ts:1961-2026`.
- Invariants: `invariants-extra.ts:846-880`.

## What could not be verified

- Actual dispatcher routing and runtime outcomes (no probe authorised).
- Realised per-day profit and payback (requires a 365-day run; arithmetic only here).
- The actual raw milk lot value at a given seed (set by the milking path; an illustrative catalog-based value was used and labelled).

## Commands / queries used

- `find src/farmbench -type f`, `ls`, `wc -l` for the source map.
- `grep`/`grep -rn` patterns (ripgrep was not installed): `advanceProcessingNight|buildProcessingLine|processValueAddedBatch|get_value_added_status|finishedGoodSaleGate|finishedGoodPriceCentsPerKg|gradedLotSaleGate`, `computeNav|structures|valueAdded`, `POSTHARVEST_LINES|POSTHARVEST_PROCESSING_WINDOW_DAYS`, `fallbackArgKeysFor|validationInputSchema|inputSchemaGenerated`, `milk`, `STARTING_CASH_CENTS`.
- Direct file reads of the modules cited above and `lat.md/crop-operations.md`.

## Evidence-class summary

- source-verified: all findings and stage claims with file:line.
- committed-artifact: the prompt's "Current implementation notes" (VF4 caveat, CF/PH resolution notes); used only as dated context.
- runtime-probed: none.
- historical: prior audit knowledge not consulted for current status.

## Notes on the AGENTS.md checklist

No files under `lat.md/` or source were modified by this audit, so no lat.md update was required. The `lat` CLI was not run (not installed; the brief forbids it).

## Enhancement pass

Re-ran the audit against current source on the fixed setup (seed 42, current ruleset, `standard` canonical opening, 365-day horizon). Runtime was **not re-probed**.

### Re-verified (source-verified)

- `PROCESSING_LINES.cheese` (`value-added-processing.ts:56-68`), caps (`:288`, `:291`).
- Build/batch/Night/disposal/price/gate (`value-added-processing.ts:542-616`, `:619-915`, `:925-1000`, `:1003-1077`, `:206-214`, `:434-469`).
- Direct book cap arithmetic (`market-sale-paths.ts:690`; `market-channels.ts:1054-1055`, `:1100-1115`; milk 42 ¢/lb in `catalog/data/products/livestock.json:67-81`).
- `sell_product` selection/gate/error (`markets.ts:170-175`, `:203-214`, `:844-867`), register settlement and 2× anti-mint cap (`markets.ts:215-231`; `engine/markets.ts:942-950`).
- Gate parity (`finishedGoodSaleGate` call sites: `market-channels.ts:810`, `markets.ts:203`, `markets-specialty.ts:967`, `market-system.ts:1476`, `community.ts:451`).
- Night caller (`labor-system.ts:500`); NAV (`scoring.ts:565-590`, `:618-640`); alerts (`observe-alerts.ts:1961-2026`); invariants (`invariants-extra.ts:846-880`); packaged (`input-schema-fallbacks.ts:245-250`, `:1038`).

### Found changed / corrected

- F-CHEESE-02: no `lotId` support in the finished-good branch; `sell_direct` shares first-lot blocking.
- F-CHEESE-08: `product_id`-only yields `VALIDATION_ERROR`, not a silent failure.
- New: NEW-01 labour-rate unit mismatch.
- Stale line reference: `availableToolsForState` is now at `src/farmbench/tools/registry.ts:866` (reports cited `:747-771`); availability claim unchanged.

### What could not be verified

- Dispatcher routing and runtime outcomes; realised per-day profit and payback (requires a 365-day run).
- The actual milk lot value at a given seed (catalog 42 ¢/lb used; the direction of the F-CHEESE-01 gap is robust because the register is 1.8× the book at that value).

### Queries used

- `grep`: `PROCESSING_LINES`, `finishedGoodSaleGate|gradedLotSaleGate`, `POSTHARVEST_PROCESSING_WINDOW_DAYS`, `POSTHARVEST_LINES`, `lotQualityPricingInputs|qualityAdjustedPriceCents|settledLotPriceCents`, `availableToolsForState`, `structureNavBasisCents`, `LABOUR_CENTS_PER_MINUTE|CENTS_PER_HOUR`, `'milk'` in catalog products.
- `read`: `value-added-processing.ts`, `market-channels.ts`, `markets.ts`, `market-sale-paths.ts`, `direct-channels.ts`, `observe-alerts.ts`, `postharvest.ts`, `invariants-extra.ts`, `input-schema-fallbacks.ts`, `tools/registry/value-added-processing.ts`, `scoring.ts`, `labor-system.ts`, `catalog/data/products/livestock.json`, `lat.md/crop-operations.md`.

### Evidence-class summary

- source-verified: all re-checked findings and NEW-01.
- committed-artifact: the prompt's "Current implementation notes" (VF4 caveat, CF/PH resolution notes); VF4 is contradicted by current source.
- runtime-probed: none.
- historical: none used to establish current status.
