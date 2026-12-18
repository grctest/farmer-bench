# Findings and fixes

Severity-ranked. Every finding is source-verified in this checkout with a file/symbol pair and, where it is a live path, its caller chain. No tests or season probes were run (operator constraint), so nothing here is labelled runtime-probed.

**Counts: 2 High, 7 Medium, 6 Low.**

---

## High

### H1 — `t` is a US short ton in post-harvest math and a metric tonne in root storage

- **Where:** `src/farmbench/engine/postharvest.ts#lotQuantityKg` (229-262; `'t'` grouped with `'short_ton'` at 242-244) and `#kgToLotUnit` (265-298; 278-280) use `shortTonsToKilograms`/`kilogramsToShortTons` (`core/units.ts` 113-120, 907.18474 kg). `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` (141-145) and `#rootQuantityFromCwt` (148-152) use `CWT_PER_TONNE = 22.046226` (line 132), i.e. 1,000 kg. `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest` (534-553) treats any other unit as a short ton (line 550). `CANONICAL_UNITS.mass` omits `t` (`core/units.ts` 13-20), and `invariants.ts#isFractionalInventoryUnit` special-cases it (1514-1521).
- **Live caller chain:** `process_harvest_lot` (`tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` 103-133) → `processHarvestLot` → `lotQuantityKg`/`kgToLotUnit`; versus `store_root_crop` (`tools/registry/storage.ts#storageToolEntries` 2797-2808) → `rootQuantityCwt` (`storage.ts` 2963, 3022).
- **Impact:** a 35 `t` sugar-beet lot is 31,751.47 kg to processing but ≈34,999.98 kg to storage: trim loss, labour, energy and line capacity are priced on 9.3% less mass than the store's capacity and decay read. `t` is a live catalog unit (`catalog/data/crops/sugar_beet.json`, `yield_ceiling.unit = "t/ac"`, `base_price.unit = "t"`).
- **Fix:** declare `t` as the metric tonne in `CANONICAL_UNITS.mass`; replace the `'t'` cases in `lotQuantityKg`/`kgToLotUnit` with `tonnesToKilograms`/`kilogramsToTonnes`; make `residueKgHaForHarvest` switch explicitly on unit; derive `CWT_PER_TONNE` from `100 / 0.45359237` and export it from `core/units.ts`.

### H2 — Fractional `cwt`/`t`/`tonne`/`short_ton` lots are minted but cannot be sold

- **Where (writers):** `src/farmbench/engine/postharvest.ts#processHarvestLot` stores `keptUnits` (605, 647) and the raw remainder (662-669); `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` stores `outputKg` (1011, 1117); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` stores `candidate.quantity - take` (890-915).
- **Where (sale gate):** `src/farmbench/engine/markets.ts#sellSpotLot` (932) → `assertSaleAmounts` (990, 1141-1159) → `assertNonNegativeInteger` (1155) for every unit except `kg`/`lb`/`L` (1150-1156).
- **Live caller chain:** writers are reached by the `process_harvest_lot`, `process_value_added_batch` and every inventory-consuming tool. Sellers funnel through `sellSpotLot`: `sell_spot` (`markets-tool-sell-spot.ts` 769), `market-channels.ts` 1259, `community.ts` 1102, `markets.ts` 869, `logistics.ts` 1923, `marketing-contracts.ts` 1281, `market-system.ts` 1785.
- **Failure surface:** `sell_spot` and `sell_direct` catch everything and return `INVALID_SALE` with a message (`markets-tool-sell-spot.ts` 978-984; `market-channels.ts` 1377-1383); the rejection rests on that catch-all, not on a quantity contract. Other outlets pre-check (`trade_with_neighbour` requires a positive safe integer at `community.ts` 915-922; `sell_forage` requires finite/positive at `markets.ts` 716-731) or pass engine-derived integers.
- **Impact:** a graded potato (`cwt`) or sugar-beet (`t`) lot has no legal sale outlet: the integer part can be sold leaving a stranded fraction no outlet accepts, and the whole lot is refused as `INVALID_SALE` with no structured lot/quantity reason. Contradicts `lat.md/marketing-channels.md` line 133.
- **Fix:** share one sale-precision table between the hub, `assertSaleAmounts` and observation; either admit all continuous mass/volume units or round native quantities at the writers. Replace catch-alls with typed handling that maps caller-caused refusals to `ToolInputError`/`INVALID_SALE` with structured data and lets genuine faults surface.

---

## Medium

### M1 — The hub's non-negative sweep exempts every mass/volume inventory quantity

- **Where:** `src/farmbench/engine/state/invariants.ts#isFractionalInventoryUnit` (1514-1521) and `#assertNonNegative` (1524-1657; weaker predicate at 1641-1645). Mass, volume and `t` labels are collected at 1558-1567.
- **Live chain:** `assertStateInvariants` (127-240) runs after every state-changing tool call (`dispatcher.ts` 1618-1620), at Night close (`facade.ts` 329-346) and on persisted reads.
- **Impact:** `97.97 kg`, `9.7 cwt`, `0.045 t`, `0.0001 L` lots are valid state. `lat.md/invariants.md` line 15 advertises "non-negative safe-integer sweeps", while `lat.md/crop-operations.md` lines 108/119 say continuous mass may be fractional. The documented guarantee is ambiguous, and the fractional sale dead end (H2) is invisible to the hub.
- **Fix:** settle the contract; if continuous, document the exact exempt units and require a bounded decimal grid (or exact scaled integers); if integer, round at the writers. Update `lat.md/invariants.md`.

### M2 — `assertSafeInteger`/`assertNonNegativeInteger` are absent from every inventory write

- **Where:** `assertSafeInteger` callers are limited to money code, `core/units.ts`, `ledger.ts`, `nav.ts` and `financial-report.ts`. `assertNonNegativeInteger` has exactly one production caller, `markets.ts` 1155, which itself exempts `kg`/`lb`/`L`.
- **Docs contradicted:** `lat.md/core-primitives.md` line 23 ("physical quantities must instead pass assertNonNegativeInteger"), `lat.md/persistence.md` line 31.
- **Unguarded choke points:** `consumeInventoryQuantity` (`storage-logistics.ts` 873-917), `processHarvestLot`, `processValueAddedBatch` (1117), `care.ts` 675, `consultation.ts` 1010, seed draw-down (`registry-work-order-planting.ts` 566-581).
- **Fix:** call a unit-aware guard at those choke points and at the dispatcher for `quantity`/`qty`.

### M3 — Night bin shrink rounds to the lot's native unit, so `t`/`short_ton` root lots never lose anything

- **Where:** `market-system.ts` 665-683; `drying.ts#grainNightShrinkLoss` (726-757, `Math.round` at 754) → `storage-logistics.ts#binSpoilageLossByUnit` (1289-1310) → `rootQuantityFromCwt` (148-152).
- **Worked example:** 35 `t` → 771.61791 cwt → 1 cwt loss → 0.04536 t → rounds to 0; the lot never shrinks, so the same rounded result repeats every night. `short_ton` gives 0.05 → 0. Small `kg` lots round to 0 as well.
- **Impact:** storage spoilage is silently disabled for tonne-denominated root lots; no `storageLossCents` is posted (`market-system.ts` 702).
- **Fix:** carry loss in a fine internal unit or persist the residual; round only at money/display boundaries.

### M4 — `consumeInventoryQuantity` leaves dust lots and accepts fractional takes without a unit-aware guard

- **Where:** `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (873-917): full consumption requires exact `take >= lot.quantity` (891-892), otherwise the fractional remainder is written (904).
- **Live chain:** called by `markets.ts` 1053, `value-added-processing.ts` 1050, `forage.ts` 821/853, `perennial-blocks.ts` 1216/1300, `flower-enterprise.ts` 731, `diversified-enterprises.ts` 1603, `markets-specialty.ts` 1186/1552/1601.
- **Impact:** sub-epsilon lots accumulate across the season; inventory has no hub length cap and observation slices are bounded, so dust can crowd live lots out of visible slices.
- **Fix:** epsilon-based full consumption, drop sub-epsilon lots, and add an invariant that positive lots exceed a published epsilon.

### M5 — The per-tick summary tier checks almost nothing

- **Where:** `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (243-273); `tick.ts` 109/116-118; `facade.ts` 329-346.
- **Impact:** every tick checks only schema, cash/ledger equality, cash safe-integer-ness and four non-negative counters. Day-phase engine mutations to inventory or other money fields are unchecked until Night close. Tool commits are still fully checked (`dispatcher.ts` 1618-1620), so this targets engine writers, not agent calls.
- **Fix:** add inventory quantity/value and finance debt/obligations to the summary tier.

### M6 — `programsState.funds` is money-adjacent but only checked as finite non-negative numbers

- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (2009-2022). Only co-op call keys are stricter (`invariants.ts#assertCoopState` 323-368). Writers: `programs.ts` 674-675, 727-728, 1093-1094; `finance.ts` 2299-2300; `finance-credit.ts` 528-529, 708-709; `waste-system.ts` 581; `lender.ts` 788; `community.ts` 667.
- **Impact:** fractional cents can enter a map that later feeds program pools, prepaid tax and delivery-miss counters.
- **Fix:** validate by typed key: money keys non-negative safe integers, sequence keys positive safe integers.

### M7 — `quantity`/`qty` are unbounded numbers in the generated schemas, and the sale catch-all mislabels faults

- **Where:** `quantity: { type: 'number' }` (`src/farmbench/tools/input-schema-fallbacks.ts` 1787 via `toolArgSchema` 1841-1858; `qty` via `NUMERIC_KEY_SUFFIX` 1422-1423). `numberArg` accepts any finite number and defaults to 0 (`tools/registry-types.ts` 405-412). Handler checks are ad hoc: `community.ts` 915-922 (safe integer, positive), `markets.ts` 716-731 (finite, positive), `market-channels.ts` 585-591 (finite, positive), `input-market.ts` 617-623 (safe integer, positive), `registry-work-order-planting.ts` 968-991 (safe integer for seed). `sellSpotLot` throws `RangeError` for non-positive (`markets.ts` 967), over-sale (982-989), fractional discrete units (990) and over-reserved quantities (1003-1012).
- **Live chain:** dispatcher Ajv validation (`runner/tool-validation.ts#validateToolArgs` 252-327) → handler → `sellSpotLot`. `sell_spot`'s catch-all (`markets-tool-sell-spot.ts` 978-984) relabels even a genuine programming `TypeError` as `INVALID_SALE`, hiding a harness fault from attempt scoring, and its rejection carries no `lotId`/`requestedQuantity`/`lotQuantity`.
- **Impact:** there is no single safe-integer authority at the tool boundary; correctness depends on each handler remembering its own check, and a future quantity-reading tool inherits an unbounded input. The catch-all also hides genuine faults from attempt scoring, while any handler without its own check would expose the `RangeError` → `HARNESS_ERROR` path. `lat.md/error-model.md` line 15 promises a different classification.
- **Fix:** add `exclusiveMinimum: 0` (and unit-aware integer constraints) to the schema fragments; introduce one shared unit-aware quantity parser; replace the catch-all with typed handling that returns structured `INVALID_SALE` for caller errors and rethrows genuine faults.

---

## Low

### L1 — Published helpers with no live caller

- **Where:** `applyRatioHalfEven`, `allocateMoney`, `moneyFromCents` (only called by `allocateMoney`), `roundHalfEvenRatio` (only by `applyRatioHalfEven`) in `core/money.ts` 49-154; `acresToSquareMetres`, `squareMetresToAcres`, `hectaresToAcres`, `usGallonsToLitres`, `litresToUsGallons`, `fahrenheitToCelsius`, `celsiusToFahrenheit`, `fahrenheitDaysToCelsiusDays`, `celsiusDaysToFahrenheitDays`, `fromScaledInteger` in `core/units.ts` 53-210.
- **Reachable only through:** `src/farmbench/public/core.ts` (73-127) and tests.
- **Fix:** wire them into the conversion/allocation paths (this would also address M1/M3/M4) or mark them `@intentional-unwired` and stop presenting them as live primitives.

### L2 — Plain converters never round or guard

- **Where:** `src/farmbench/core/units.ts#convertByFactor` (213-218) asserts only finiteness; all mass converters return binary64 fractions and none uses `toScaledInteger` (184-196).
- **Fix:** route stored conversions through `toScaledInteger` or a unit-aware integer helper.

### L3 — Money is signed, not non-negative

- **Where:** `core/money.ts#assertSafeInteger` (15-20) accepts negatives; `finance.cashCents` is only safe-integer-checked (`invariants.ts` 1646-1648); overdraft is modelled. `lat.md/core-primitives.md` line 23 says negative totals are valid money.
- **Fix:** document the signed-cash contract; keep `assertNonNegativeInteger` for physical quantities and asset-like balances.

### L4 — `pendingInputs` quantities have no unit

- **Where:** `src/farmbench/engine/observe.ts` 2799-2805.
- **Fix:** publish `unit` alongside `quantity`.

### L5 — Forward-contract quantities are finite, not safe integers

- **Where:** `invariants.ts` 1787-1851: `quantity`, `deliveredQuantity`, `shortfallQuantity` are finite-only, while `priceCentsPerUnit` and `settlementCents` are safe integers.
- **Fix:** validate per unit, matching inventory.

### L6 — Truncated tonne constant

- **Where:** `src/farmbench/engine/storage-logistics.ts` 132: `CWT_PER_TONNE = 22.046226` vs the exact `100 / 0.45359237`.
- **Fix:** derive it from the shared pound constant.
