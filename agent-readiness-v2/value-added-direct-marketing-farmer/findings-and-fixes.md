# Findings and fixes — value-added / direct-marketing farmer (v2)

Severity: **Critical** blocks the strategy outright; **High** silently destroys value, leaves a sub-tree unreachable, or misleads; **Medium** partial/dead wiring or unpriced constraints; **Low** cosmetic/naming/schema. All line numbers refer to the checked-out v2 tree and were re-verified (v1 line numbers were not trusted). Status labels: **FIXED**, **PARTLY FIXED**, **STILL OPEN**, **NEW**.

Evidence base: fixed-seed `1` dispatcher probes (`createRun` → `createSession` → `invokeTool`) plus `tests/unit/tools/wave-a-value-added.test.ts`. No live model provider used.

---

## F-01 — Critical: no public tool sells a finished-good lot or posts cash — **FIXED**

**v1 claim.** `processed_*` had no price, catalog row, channel acceptance, or settlement path; every sale tool rejected.

**Current evidence.** Finished-good pricing lives in `PROCESSING_LINES[*].salePriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts:25-86`) and `finishedGoodPriceCentsPerKg` (`:96-104`). `sell_product` uses it at `src/farmbench/tools/registry/markets.ts:950-980` → `sellFinishedGoodLot` (`:91-147`): finds a positive-quantity lot, rejects `spoiled` batches (`EXPIRED_PRODUCT`, `:118-121`), settles via `sellSpotLot` at the engine price, and reports `ignoredArgs`. `sell_direct` uses it at `src/farmbench/tools/registry/market-channels.ts:216,257,321-336,493-544`. Probe: `sell_direct processed_cheese` → `OK`, `priceCentsPerUnit:8500`, `revenueCents:93,330`, `ignoredArgs:['priceCents','priceCentsPerKg']`, cash `+93,330c`, lot qty `→ 0`. Regression: `tests/unit/tools/wave-a-value-added.test.ts:89-230`.

**Fix.** None required; verified closed.

## F-02 — High: no public tool produces a raw lot the processor accepts — **FIXED (milk) / residual NEW N-1**

**v1 claim.** Exact gate `unit === 'kg' && productId === inputProductId` had no public producer (milk was `lb`, `produce`/`meat` never minted).

**Current evidence.** `rawInputProductId` (`value-added-processing.ts:107-120`) + `collect unit:'kg'` (`src/farmbench/tools/livestock/registry-livestock.ts:522-538, 699-716`) normalize a dairy `milk` lot to `{productId:'milk', unit:'kg'}` at the published `LB_PER_KG` rate. Probe: `collect {product:'milk', unit:'kg'}` → `OK {quantity:99.79, unit:'kg', productId:'milk', sourceUnits:220, rawInput:'milk'}`. Regression `wave-a-value-added.test.ts:98-120`. **However**, `produce`/`meat` still have no public kg producer — see N-1.

**Fix.** None for the milk path. Complete N-1 to close the remaining half.

## F-03 — High: shelf-life decay never fires on owner-only farms — **FIXED**

**v1 claim.** `advanceProcessingNight` sat behind a labour-only night block skipped when `state.labour === undefined`.

**Current evidence.** `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-555`) calls `advanceProcessingNight` at `:545` and is invoked from both the `state.labour === undefined` early-return path (`:585-600`, call at `:595`) and the hired-labour path (`:927`). Probe: staged day-1 batch with 1-day shelf life on the owner-only seed-1 farm spoiled after 3 `end_day`s, finished lot `85,000c → 34,000c`, and `sell_product` returned `EXPIRED_PRODUCT`. Regression `tests/unit/engine/wave-a-night-passes.test.ts` (per implementation-status).

**Fix.** None required; verified closed.

## F-04 — High: finished-good valuation preserves raw value per kg — **FIXED**

**v1 claim.** `outputValueCents = source.valueCents/source.quantity * outputKg` destroyed value (cheese: 42,000c milk → 4,620c lot).

**Current evidence.** Each profile now has `salePriceCentsPerKg` (`value-added-processing.ts:25-86`) and `outputValueCents = Math.round(profile.salePriceCentsPerKg * outputKg)` (`:314`). Probe: 99.79 kg / 9,406c milk → 10.98 kg `processed_cheese` valued 93,330c (8,500c/kg).

**Fix.** None required; verified closed.

## F-05 — High: specialty IP/cleanout/refuge gates computed but not applied — **PARTLY FIXED**

**v1 claim.** Gates echoed in `data` only; payable was always the flat `contractSettlementCents`.

**Current evidence — fixed part.** `markets-specialty.ts:249-257` computes `ipSettlementCents` and posts `ipPayableCents = Math.max(amount, ipSettlementCents)` (`:364-387, 444-479`); malting pays an in-spec premium or feed fallback (`:282-363`); caller price marks ignored. Wave B (`market-sale-paths.ts#settledLotPriceCents:104-172`, `GRADE_DISCOUNTS:21-36`) routes grade/IP/settled value to cash. Probe: settled lot value 2,000,000c posted to cash.

**Current evidence — still open.** `cleanoutMet`/`offTypeMet` are computed from **caller-supplied** `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct` (`:258-264`) and never gate payment; `passedSpec` is a caller boolean (`:249-254`); `refugeComplianceMet` is used only at `src/farmbench/engine/input-market.ts:298`; `failedLotPriceCents`/`FAILED_LOT_DISCOUNT_CENTS_PER_BU` remain in `src/farmbench/engine/specialty-contracts.ts:106-152`, unused by the settlement tool.

**Fix (exact).** In `markets-specialty.ts#settle_specialty_contract`, derive cleanout/off-type/refuge from state (equipment/bins and the signed programme via `cleanoutHoursRequired`, `refugeComplianceMet`, `REFUGE_REQUIRED_PCT`), pay `ipSettlementCents` only when all gates pass, otherwise pay `failedLotPriceCents` and downgrade grade; refuse settlement on unmet refuge. Stop accepting caller compliance values as gating inputs.

## F-06 — Medium: `place_limit_order` is a notice-only no-op advertised as `OK` — **PARTLY FIXED**

**Current evidence.** `src/farmbench/tools/registry/markets.ts:753-777` now states fills are not simulated and returns `{status:'resting', fillSimulated:false, cashEffectCents:0}`, but still returns `OK`; `NOT_SIMULATED` is not registered in `src/farmbench/tools/tool-codes.ts`.

**Fix (exact).** Return `NOT_SIMULATED` from `markets.ts:767-776` and register the code, or implement a fill seam in `src/farmbench/engine/market-system.ts` that rests a limit against the daily price path and calls `sellSpotLot` when crossed.

## F-07 — Medium: value-added enterprise invisible to observation/levers — **FIXED**

**Current evidence.** `src/farmbench/engine/observe.ts` declares `Observation.valueAdded` (`:418`), populates it at `:915-918` from `valueAddedObservation` (`:1424-1435`), emits a `value_added:spoilage` alert (`:1408-1421`), projection of up to four opportunities with `{id,tool,label,requires}` (`:841-848`), and named deadlines (`:714-723,1270-1404`). `src/farmbench/engine/profit-opportunities.ts:23-45` adds `value_added_batch`, `direct_sale`, `specialty_sale` levers with state-backed availability (`:154-159`).

**Fix.** None required; verified closed. (Minor: refine `requires` strings — stage 1.)

## F-08 — Medium: line capital immediately written down ~50% in NAV — **STILL OPEN**

**Current evidence.** `buildProcessingLine` sets `resaleValueCents: Math.round(capitalCents / 2)` (`value-added-processing.ts:225`); `buildPostharvestLine` sets `Math.round(capitalCents * 0.5)` (`postharvest.ts:164`); holding NAV sums structures at resale value (`src/farmbench/engine/scoring.ts:115-116`; forced basis `:252`). Probe: `wash_pack` (1,200,000c cash) moved NAV `27,486,000 → 26,886,000` (−600,000c). No `capitalInvested` NAV component exists.

**Fix (exact).** Book structures at `capitalCents` on install and depreciate via `structuresWearNight`, or credit a first-year `capitalInvested` component; align `resaleValueCents` in both builders; re-check `FORCED_LIQUIDATION_HAIRCUTS.structures` (`scoring.ts:252`) so holding ≥ forced.

## F-09 — Low: `get_value_added_status` has no fallback schema entry — **FIXED**

**Current evidence.** `src/farmbench/tools/input-schema-fallbacks.json` now contains `"get_value_added_status": ["action","lineId","batchId"]`; `input-schema-fallbacks.ts#fallbackArgKeysFor:149` merges `COMMON_TOOL_ARG_KEYS` into every fallback.

**Fix.** None required.

## F-10 — Medium: food-safety/traceability/chain-audit do not cover processed goods — **STILL OPEN**

**Current evidence.** `src/farmbench/engine/food-safety.ts:14-24` (`RESIDUE_TESTED_PRODUCTS`) lists raw animal products only; `:169-176` `traceabilityComplete` checks only non-empty id/productId; `src/farmbench/engine/lifecycle-chains.ts:101-308,318` has only `crop-season`, `dairy-day`, `apiary-season`, `livestock-herd`; `processValueAddedBatch` (`value-added-processing.ts:258-390`) never calls `matchingWithdrawalActive`. Partial mitigation: milk collection blocks withdrawn/SCC/temperature-failed milk (`registry-livestock.ts:552-648`).

**Fix (exact).** Add a `value_added` chain with cleanout/label/traceability/withdrawal duties in `lifecycle-chains.ts`; propagate `sourceLotId`/herd withdrawal into `ProcessingBatchState` (`value-added-processing.ts:144-154`) and gate finished-good sale; include `processed_*` ids in residue-test selection; make `file_log_entry` targets count toward those duties in `src/farmbench/engine/operations-log.ts#recordsDue`.

## F-11 — Medium: value-added capacity per-call, not per-day, rejects large lots — **PARTLY FIXED**

**Current evidence — fixed part.** `ValueAddedState` carries `processedDayKey`/`processedTodayKgByLine` (`value-added-processing.ts:156-164`); the gate sums same-day usage (`:275-292`) and records the increment (`:378-384`). Probe showed `processedTodayKgByLine:{'VAL-cheese-0-1-1':99.79}`.

**Current evidence — still open.** A lot larger than `capacityKgPerDay` is rejected outright (`value-added-processing.ts:280-292`) rather than partially processed; post-harvest correctly uses `Math.min(lot.quantity, remaining)` (`postharvest.ts:201-205`).

**Fix (exact).** In `processValueAddedBatch`, process `Math.min(source.quantity, capacity - processedKg)`, consume only that slice via `consumeInventoryQuantity`, and scale labour/energy/output; extend `assertValueAddedState` (`src/farmbench/engine/state/invariants-extra.ts:706-738`) to bound the seam.

## F-12 — Low: `send_to_processing` name misleads about finished-good processing — **STILL OPEN**

**Current evidence.** `src/farmbench/tools/registry/markets.ts:1263-1268` is still the livestock-carcass receivable tool (species + head count, 14-day cash). Description now says "Send livestock to processing", but the bare name remains misleading.

**Fix (exact).** Rename to `send_livestock_to_processing` with a migration alias via `TOOL_ARG_ALIASES` in `src/farmbench/tools/registry-types.ts`; point its description at `sell_direct`/`sell_product` for finished goods; update `lat.md/marketing-channels.md` and `lat.md/tool-catalog.md`.

---

## NEW findings

### N-1 — High: canning, freezing and curing lines have no public raw kg producer — **NEW / open**

**Evidence.** Gate `source.unit === 'kg' && source.productId === profile.inputProductId` (`value-added-processing.ts:270-274`) with inputs `milk`, `produce`, `meat` (`:25-86`). `milk` is producible (F-02). `produce` is never minted anywhere in `src/`. `rawInputProductId` maps `pork`/`lamb`/`graded-carcass`/`meat-chicken` → `meat` (`:110-119`), but `collect` rejects those ids as non-daily-collectable (`registry-livestock.ts:475-489`) and `process_livestock` emits `spent-hens`/`pork`/`lamb`/etc. lots in `head`/`lb` (`animal-care.ts:859-905`), not a `meat` kg lot. Three of five lines cannot be run from the tool surface.

**Fix (exact).** Add a public `buy_raw_lot`/`deliver_as_lot` tool booking `{productId:'produce', unit:'kg'}` with a ledger debit, and extend `process_livestock` (or `collect`) to emit `{productId:'meat', unit:'kg'}` via `rawInputProductId`/`LB_PER_KG`. Alternatively apply `rawInputProductId` inside `processValueAddedBatch`'s gate and add an `inputProductIds` alias list per profile. Add tests driving all five lines with tool-produced lots.

### N-2 — High: `processHarvestLot` zeroes the source lot — **NEW / open**

**Evidence.** When `quantityKg === lot.quantity`, `postharvest.ts:205,228-233` rewrites the lot with `quantity:0` but `valueCents:processedValue` and `grade:'A'`. Probe: `L-002` `{2000 kg, 76,000c}` → `{0 kg, 86,990c, grade A}`. The premium is stranded on an unsellable quantity-0 lot (`sellSpotLot` requires `quantity > 0`). Acknowledged in `lat.md/crop-operations.md` ("processHarvestLot still leaves a zero-quantity graded lot that no sale tool accepts").

**Fix (exact).** In `postharvest.ts#processHarvestLot`, mint a separate output lot holding `keptKg`/`processedValue` (and set the source lot to 0/0), or keep the source lot at `keptKg` with `processedValue`; add a regression asserting `quantity > 0` and a successful `sell_spot` after processing.

### N-3 — High: fixed-cost/yield calibration leaves a seed-1 year unprofitable — **NEW / open**

**Evidence.** Seed-1 no-strategy 365-day dispatcher run: opening NAV `27,486,000c` → final `22,067,345c` (−`5,418,655c`, ~−$54k), final cash `4,593,345c`. Matches `agent-readiness/implementation-status.md` "Remaining work #1" and `README.md:3-7`; no profitability floor in `scripts/check-reference-year.ts`. Even a fully-run cheese line only nets ~`50,670c` per batch, and the 50% NAV write-down (F-08) plus household draw/rent dominate.

**Fix (exact).** Requires external agronomic/economic data to set defensible replacement values, rent, and household draw; then add a defensible profitability floor to `scripts/check-reference-year.ts`. Do not patch with an arbitrary local constant.

### Verified strengths (not findings)

- `process_livestock` mints saleable graded inventory: `animal-care.ts:738-905` produces a `grade:'A'`, catalog-priced lot; probe `spent-hens` lot sold via `sell_product` for `155c` cash. Withdrawal/quarantine gates enforced (`:803-835`).
- Owner-only night passes include processing/grass/hatchery/etc. (`labor-system.ts:535-555,585-600,927`).
- Grade table reaches cash (`market-sale-paths.ts:21-36,104-172`); caller price overrides cannot mint revenue.

## Verification summary

| Check | Result |
|---|---|
| Non-test docs read + root README | Done (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) |
| Orientation tools reachable | `get_value_added_status`, `get_postharvest_status`, `get_profit_levers`, `get_upcoming_obligations`: `OK` with real data |
| Line builders + NAV | `build_postharvest_line`, `build_processing_line`: `OK`; 50% capital write-down confirmed |
| Raw kg lot from tools | `collect unit:'kg'` milk lot: `OK` (with staged lactating herd); `produce`/`meat`: no public producer |
| `process_livestock` graded lots | `spent-hens` lot minted and sold for cash: `OK` |
| Value-added batch | `process_value_added_batch`: `OK`, finished lot valued at 8,500c/kg |
| Finished-good cash sale | `sell_direct`/`sell_product` of `processed_cheese`: `OK`, cash +93,330c, caller price ignored |
| Shelf life | Owner-only night spoils batch, 60% haircut, `EXPIRED_PRODUCT` at sale |
| Premium-to-cash | `settle_specialty_contract` posted 2,000,000c settled lot value |
| 365-day season | Completed without harness crash; NAV −5,418,655c |
| Live model provider | Not used |
