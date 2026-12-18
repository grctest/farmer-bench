# Stage 4 — Money postings: do cash and price fields stay safe integers after each posting?

**Question.** After every posting, are cash, price and settlement fields non-negative safe integers (with the documented signed-cash exception)?

## What works

The ledger is the strongest part of the slice.

- `src/farmbench/engine/ledger.ts#validatePostingEntries` (664-683) rejects an unknown account, a repeated account, and any entry whose `amountCents` is not a **positive safe integer**.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (150-266) validates entries (175), requires debits to equal credits (176-191), and asserts every updated account total with `assertSafeInteger` (208-213). It also refuses a posting sequence beyond the safe range (242-248).
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (438-514) re-validates every persisted posting's entries, its balance, once-key uniqueness, and that each stored account row equals the journal projection. The hub calls it on every commit: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` → `assertLedger` (1232-1271) → `assertLedgerBalanced`, and also requires `ledger cash == finance.cashCents` (1235-1237) and term-loan balances to match (1262-1270).
- NAV totals are asserted safe integers before scoring: `src/farmbench/engine/state/nav.ts` lines 37 and 61-64.
- Balanced multi-leg postings are used consistently in the settlement paths I traced (for example `postharvest.ts` 676-699 and 824-850, `value-added-processing.ts` 1086-1105).

## What is broken or missing

### H2 (High) — fractional lots in `cwt`/`t`/`tonne`/`short_ton` are minted, but the sale gate refuses them

**Writers (live):**
- `process_harvest_lot` → `src/farmbench/engine/postharvest.ts#processHarvestLot` (500-732): `keptUnits = kgToLotUnit(targetKeptKg, lot.unit, lot.productId)` (605) is stored as the graded lot's `quantity` (647), and the raw remainder `lot.quantity - consumedUnits` (667). For a 10 `cwt` lot at 3% trim, `keptUnits = 9.7`.
- `process_value_added_batch` → `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`: `consumedUnits = maximumUnits` (977-980), `consumeInventoryQuantity` (1050-1054), and `outputKg = Math.floor(consumedKg * yieldRatio * 1000) / 1000` stored at line 1117.
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (873-917) likewise stores `candidate.quantity - take` for every unit (904).

**Sale gate (live):** every spot/direct/elevator outlet funnels through `sellSpotLot` (`src/farmbench/engine/markets.ts` 932): `assertSaleAmounts(quantity, priceCentsPerUnit, lot.unit)` at 990 → 1141-1159. Fractional quantity is allowed only when the unit is `kg`, `lb` or `L` (1150-1156); for `cwt`, `t`, `tonne`, `short_ton`, `g`, `US_gal`, etc. it calls `assertNonNegativeInteger` (1155). Live callers of `sellSpotLot` include `sell_spot` (`markets-tool-sell-spot.ts`:769), direct channels (`market-channels.ts`:1259), neighbour sales (`community.ts`:1102), forage sales (`markets.ts`:869), elevator settlement (`logistics.ts`:1923), forward contracts (`marketing-contracts.ts`:1281) and the Night limit fill (`market-system.ts`:1785).

**Failure surface:**
- `sell_spot` and `sell_direct` wrap settlement in a catch-all and return `INVALID_SALE` with only a message (`markets-tool-sell-spot.ts` 978-984; `market-channels.ts` 1377-1383). The rejection is not driven by any quantity contract; it depends entirely on that catch-all. Other outlets either pre-check the quantity (`trade_with_neighbour` requires a positive safe integer at `community.ts` 915-922; `sell_forage` requires finite/positive at `markets.ts` 716-731) or pass engine-derived integers.
- The `RangeError` itself comes from `assertNonNegativeInteger` (`core/money.ts` 31-33); `src/farmbench/tools/tool-codes.ts#classifyToolError` (1017-1030) would classify it as `HARNESS_ERROR` if a catch-all did not intercept it first.

**Impact:** a graded potato (`cwt`) or sugar-beet (`t`) lot has no legal sale outlet. Selling its integer part strands the fractional remainder forever (no outlet accepts it), and selling the whole lot is refused as `INVALID_SALE` with no structured lot/quantity reason. This contradicts `lat.md/marketing-channels.md` line 133, which says the unit check "keeps fractional post-harvest mass saleable".

### M7 (Medium) — `quantity`/`qty` are unbounded numbers in the generated schemas, and the sale catch-all mislabels faults

- The generated schemas type `quantity` as a bare `{ type: 'number' }` with no minimum and no integer constraint: `src/farmbench/tools/input-schema-fallbacks.ts` line 1787, built by `toolArgSchema` (1841-1858); `qty` gets the same shape through `NUMERIC_KEY_SUFFIX` (1422-1423). Ajv enforces this schema at dispatch (`src/farmbench/runner/tool-validation.ts#validateToolArgs` 252-327).
- Handlers read it with `numberArg` (`src/farmbench/tools/registry-types.ts` 405-412), which accepts any finite number and defaults to 0, then each handler applies its own check: `community.ts` 915-922 (safe integer, positive), `markets.ts` 716-731 (finite, positive), `market-channels.ts` 585-591 (finite, positive), `input-market.ts` 617-623 (safe integer, positive), `registry-work-order-planting.ts` 968-991 (safe integer for seed). `sellSpotLot` itself throws `RangeError` for non-positive (`markets.ts` 967 → 1146-1148), over-sale (982-989), fractional discrete units (990 → 1155) and over-reserved quantities (1003-1012).
- `sell_spot`'s catch-all (978-984) turns even a genuine programming `TypeError` into `INVALID_SALE`, hiding a harness fault from attempt scoring; the rejection carries no `lotId`, `requestedQuantity` or `lotQuantity`.

**Impact:** there is no single safe-integer authority at the tool boundary; correctness depends on each handler remembering its own check, and a future quantity-reading tool inherits an unbounded input. The catch-all also hides genuine faults from attempt scoring, while any handler without its own check would expose the `RangeError` → `HARNESS_ERROR` path.

**Fix:** add `exclusiveMinimum: 0` (and unit-aware integer constraints) to the `quantity`/`qty` schema fragments; introduce one shared unit-aware quantity parser used by every handler; replace the catch-all with typed handling that maps caller-caused refusals to `INVALID_SALE` with structured fields and rethrows genuine faults.

### M6 (Medium) — `programsState.funds` is a money-adjacent map checked only for finite non-negative numbers

`src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (2009-2022) requires each fund value to be a finite non-negative `number`, not a safe integer. The map mixes money (program pools, prepaid tax, delivery-miss counters, co-op call debt, collateral value) and sequence counters; writers include `src/farmbench/tools/registry/programs.ts` (674-675, 727-728, 1093-1094), `finance.ts` (2299-2300), `finance-credit.ts` (528-529, 708-709), `src/farmbench/engine/waste-system.ts` (581), `src/farmbench/engine/lender.ts` (788) and `community.ts` (667). Only co-op call keys get a stricter safe-integer check in `invariants.ts#assertCoopState` (323-368).

### L3 (Low) — money is signed, not non-negative

`src/farmbench/core/money.ts#assertSafeInteger` (15-20) accepts negatives, `assertNonNegative` checks `finance.cashCents` only for safe-integer-ness (`invariants.ts` 1646-1648), and overdraft is a modelled state (`lat.md/core-primitives.md` line 23: "Negative totals are valid money"). The prompt's "non-negative money" premise applies to physical quantities and asset-like balances, not cash.

### L1 (Low) — `allocateMoney` and `applyRatioHalfEven` have no live caller

`src/farmbench/core/money.ts` 74-154; only `public/core.ts` re-exports them. Multi-recipient cents splits therefore do not use the exact largest-remainder authority.

## Fix

1. Make the sale precision table one authority shared by the hub, `assertSaleAmounts` and the observation: either admit every continuous mass/volume unit, or round native quantities to whole units at the post-harvest/value-added write. Do not store a unit the sale gate refuses.
2. Add schema bounds for `quantity`/`qty` (`exclusiveMinimum: 0`, plus `multipleOf`/unit-specific `anyOf` where the unit is discrete), and have sale handlers pre-check against the named lot and return `INVALID_SALE` with `reason`, `lotQuantity`, `requestedQuantity`.
3. Convert caller-caused `RangeError`s in `sellSpotLot`/`consumeInventoryQuantity` into `ToolInputError` (or a coded `FarmBenchError`), so `classifyToolError` returns a retryable rejection instead of a harness fault.
4. Validate each `programsState.funds` key against a typed table: money keys as non-negative safe integers, sequence keys as positive safe integers.
5. Wire `allocateMoney` into multi-recipient settlements, or mark it `@intentional-unwired`.
