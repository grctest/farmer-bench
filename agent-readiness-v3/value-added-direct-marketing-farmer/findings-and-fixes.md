# Findings and fixes — value-added / direct-marketing farmer (v3)

Severity: **Critical** blocks the strategy outright or crashes the dispatcher; **High** destroys value, leaves a sub-tree unreachable, or misleads the dominant path; **Medium** partial wiring/unpriced constraints; **Low** naming/schema/docs. Status labels: **FIXED**, **MOSTLY FIXED**, **PARTLY FIXED**, **STILL OPEN**, **NEW**. All line numbers are from the current checked-out tree and were re-verified (v1/v2 numbers were not trusted).

Evidence base: fixed-seed `1` dispatcher probes through `createRun({seed:'1'})` → `createSession` → `invokeTool` (Bun 1.4.4, no live model provider), plus current source. `listTools()` reports 401 registered tools.

---

## F-13 — Critical: fractional finished-good quantity crashes the dispatcher at phase close — **NEW / open**

**Discovery.** Seed-1 probe: `borrow_operating_line` 5,000,000c → `buy_livestock broiler 100` → `process_livestock {headCount:20, product:'meat-chicken'}` (88 lb lot) → `build_processing_line curing` → `process_value_added_batch`. The batch returned a finished lot `VAL-LOT-VAL-curing-0-1-1-0-1-1` with `quantity: 28.74` kg. The dispatcher's automatic `closePhaseAtRoundLimit` (and an explicit `end_phase`) then threw:

```
TypeError: state contains a negative or unsafe quantity:
  inventory.VAL-LOT-VAL-curing-0-1-1-0-1-1.quantity=28.74
  at assertNonNegative (src/farmbench/engine/state/invariants.ts:959)
  at assertStateInvariants (src/farmbench/engine/state/invariants.ts:94)
  at runScheduler (src/farmbench/engine/scheduler/index.ts:681)
  at endPhase (src/farmbench/engine/facade.ts:281)
```

**Root cause.** `processValueAddedBatch` writes `quantity: outputKg` where `outputKg = Math.round(batchKg * yieldRatio * 100) / 100` (`src/farmbench/engine/value-added-processing.ts:397,452-460`). `assertNonNegative` requires each inventory `quantity` to be a non-negative safe integer (`src/farmbench/engine/state/invariants.ts:886-889,949-961`), and it runs on every tick/phase close (`src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/facade.ts#endPhase`). Cheese (0.11), butter (0.045), canning (0.9), freezing (0.97), and curing (0.72) yields make fractional kg the normal result. Two companion sites: `src/farmbench/engine/postharvest.ts#processHarvestLot:216,232` writes fractional `keptKg` (`quantityKg * (1 - trimLossPct)`), and `value-added-processing.ts:405-410` leaves a fractional source-lot remainder for partial-capacity batches via `consumedUnits`.

**Why tests missed it.** `tests/unit/tools/wave-a-value-added.test.ts:113-225` asserts fractional quantities (`toBeCloseTo(220 / LB_PER_KG, 2)`, finished-lot fractions) and never asserts invariants after a dispatcher phase close.

**Fix (exact).** In `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, compute `outputKg = Math.max(1, Math.round(batchKg * profile.yieldRatio))`, round `consumedUnits = Math.min(source.quantity, Math.round(source.quantity * batchKg / sourceQuantityKg))`, and keep per-day `processedKg` consistent; recompute `outputValueCents` from the integer output. In `postharvest.ts#processHarvestLot`, round `keptKg` and the batch `quantityKg` to integers before computing value. Add a dispatcher regression covering finished-good sale + `end_phase`, a non-round post-harvest lot, and a partial-capacity batch. (A larger alternative is to relax the invariant for kg-denominated lots and re-baseline golden hashes; integer quantization is the local fix.)

---

## F-01 — Critical: no public tool sold a finished-good lot — **FIXED (code) / runtime blocked by F-13**

**v1/v2 claim.** `processed_*` had no price, channel acceptance, or settlement; every sale tool rejected.

**Current evidence.** Pricing lives in `PROCESSING_LINES[*].salePriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts:26-123`) and `finishedGoodPriceCentsPerKg` (`:133-141`). `sell_product` routes to `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts#sell_product:1035-1080`, `#sellFinishedGoodLot:97-153`): finds a positive-quantity lot, rejects `spoiled` batches (`EXPIRED_PRODUCT`, `:124-127`), settles via `sellSpotLot` at the engine price, and reports `ignoredArgs` for caller prices. `sell_direct` does the same (`src/farmbench/tools/registry/market-channels.ts:217,240-269,322-337,494-551`); all direct/CSA/food-hub catalog channels have `channel_type:'direct'`, so they accept finished goods.

**Status.** Code fix verified; F-13 prevents reaching it in a live season. Fix F-13; no other change needed here.

---

## F-02 — High: no public producer of a processor-accepted raw lot — **PARTLY FIXED**

**v1/v2 claim.** The kg gate had no public producer (milk was `lb`; `produce`/`meat` never minted).

**Current evidence — fixed part.** `collect unit:'kg'` normalizes milk at `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock:581-648` using `rawInputProductId` (`value-added-processing.ts:169-176`) and `LB_PER_KG` (`:17`). Alias-based matching in `processValueAddedBatch` (`:353-362`) accepts `meat-chicken`/`pork`/`lamb` etc. Probe: `process_livestock` minted 88 lb `meat-chicken` (grade A, 11,440c), accepted by the curing line after cwt/lb→kg conversion (`value-added-processing.ts:155-166,178-187`).

**Current evidence — still open.** Raw-meat `collect` is dead: `RAW_MEAT_COLLECT_PRODUCTS` (`registry-livestock.ts:190-198`) maps species→meat products, but `resolveProductUnitDraw(..., explicitOnly=true)` (`:206-233`) reads `productUnitsByProductId`, which no public tool writes for meat (only wool at `src/farmbench/tools/registry/animal-care.ts:299-304`). Probe: buy 4 sheep → `collect {product:'lamb', unit:'kg'}` → `INSUFFICIENT_INVENTORY`. No `produce` lot producer exists in `src/`. Bought dairy cows start with `productUnits:0` and no `lactationDay` (`registry-livestock-sales.ts#buyLivestock:948-974`), so a short seed-1 probe with feed + parlor could not collect milk.

**Fix.** Make raw-meat collect derive a daily output from herd state (as wool does) or add a `dress` action that fills the bucket; add a public `buy_raw_lot`/`deliver_as_lot` for `produce` kg; add `lactating`/`lactationDay` to `buy_livestock` or a `freshen` action. Add tool-only tests for all three.

---

## F-03 — High: shelf-life decay never fired on owner-only farms — **FIXED**

**Current evidence.** `src/farmbench/engine/labor-system.ts:51` imports `advanceProcessingNight`; `runNightDomainPasses` calls it at `:545` and is invoked from both the owner-only early-return path (`:595`) and the hired-labour path (`:927`). Expiry/haircut at `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:492-532` with `SHELF_LIFE_SPOILAGE_SHARE=0.6` (`:196`). Sale gating at `markets.ts:124-127`, `market-channels.ts:322-337`. **Fix:** none; verified closed (subject to F-13 for a live batch).

## F-04 — High: finished-good valuation preserved raw value per kg — **FIXED**

**Current evidence.** `outputValueCents = Math.round(profile.salePriceCentsPerKg * outputKg)` (`value-added-processing.ts:397-404`), not `source.valueCents/source.quantity`. **Fix:** none; verified closed.

## F-05 — High: specialty IP/cleanout/refuge gates computed but not applied — **MOSTLY FIXED**

**Current evidence — fixed part.** `settle_specialty_contract` derives the identity record from state (`src/farmbench/tools/registry/markets-specialty.ts:235-277,690-720`), evaluates `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:580-630`, fail-closed), ignores caller cleanout/off-type/isolation/`passedSpec` values (`markets-specialty.ts:798-807`), and pays `identityPreservedSettlementCents` / `failedLotPriceCents` (`specialty-contracts.ts:147-191`; `markets-specialty.ts:809-820`). Seed-1 probe: `sign_specialty_contract ip_corn` + four `file_specialty_document` calls → `OK`, `remaining:[]`.

**Residual.** Without a signed contract or lot identity, `passedSpec` still comes from the caller (`markets-specialty.ts:703-712`). Settlement needs a market-priced lot (probe on `layer-ration` → `INVALID_SALE: no market price available`).

**Fix.** Require a signed programme or persisted identity for any specialty product; derive gates from state unconditionally; add a grown-crop premium-vs-failed-price test.

## F-06 — Medium: `place_limit_order` is a notice-only no-op advertised as `OK` — **STILL OPEN**

**Current evidence.** `src/farmbench/tools/registry/markets.ts#place_limit_order:765-790` appends a `SCHED-*` item and returns `OK {status:'resting', fillSimulated:false, cashEffectCents:0}`. Probe confirmed zero cash/inventory effect. `NOT_SIMULATED` is registered (`src/farmbench/tools/tool-codes.ts:195`) but unused by this tool.

**Fix.** Return `NOT_SIMULATED` from `markets.ts:779-788`, or implement a real fill seam in `src/farmbench/engine/market-system.ts` that rests against the daily price path and calls `sellSpotLot` when crossed.

## F-07 — Medium: value-added enterprise invisible to observation/levers — **FIXED**

**Current evidence.** `Observation.valueAdded` (`src/farmbench/engine/observe.ts:566`), population at `:1253-1256` from `valueAddedObservation` (`:1908-1916`), spoilage alert `:1892-1906`; `src/farmbench/engine/profit-opportunities.ts:23-45,298-301,405-412` adds value-added levers. **Fix:** none (minor: sharpen `requires` strings to name raw-lot prerequisites).

## F-08 — Medium: line capital immediately written down ~50% in NAV — **PARTLY FIXED**

**Current evidence — fixed part.** `buildProcessingLine` sets `resaleValueCents: profile.capitalCents` (`value-added-processing.ts:299-306`); probe NAV delta 0 for a 9,000,000c cheese line.

**Current evidence — still open.** `buildPostharvestLine` sets `Math.round(capitalCents * 0.5)` (`src/farmbench/engine/postharvest.ts:157-167`). Probe: wash/pack install 26,586,000c → 25,986,000c (**−600,000c**). Note: `snapshot(run)` from the original `createRun` object is stale; use `snapshot(session.run)` because the dispatcher replaces `session.run`.

**Fix.** Set `resaleValueCents: profile.capitalCents` in `postharvest.ts:165` (or add a `capitalInvestedCents` NAV bucket), then re-check `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.structures`.

## F-09 — Low: `get_value_added_status` had no fallback schema — **FIXED**

**Current evidence.** `src/farmbench/tools/input-schema-fallbacks.json` contains `get_value_added_status: ["action","lineId","batchId"]`, `process_value_added_batch` with `lineId`/`line_id`/`lotId`/`lot_id`, `build_processing_line` with `kind`/`lineKind`; `fallbackArgKeysFor` merges common keys. **Fix:** none.

## F-10 — Medium: food-safety/traceability/chain-audit do not cover processed goods — **STILL OPEN (partial mitigation)**

**Current evidence.** Mitigation: `processValueAddedBatch` now calls `matchingWithdrawalActive` (`value-added-processing.ts:363-367`). Still open: `RESIDUE_TESTED_PRODUCTS` lists raw animal products only (`src/farmbench/engine/food-safety.ts:14-24`); `traceabilityComplete` only checks non-empty id/productId (`:169-176`); `LIFECYCLE_CHAINS` has crop-season, dairy-day, apiary-season, livestock-herd only (`src/farmbench/engine/lifecycle-chains.ts:360-365`); no `value_added` chain.

**Fix.** Add a `value_added` chain with cleanout/label/traceability/withdrawal duties in `lifecycle-chains.ts`; propagate `sourceLotId`/herd withdrawal into `ProcessingBatchState` (`value-added-processing.ts:212-223`) and gate finished-good sale; include `processed_*` in residue-test selection; make `file_log_entry` targets count in `src/farmbench/engine/operations-log.ts#recordsDue`.

## F-11 — Medium: value-added capacity per-call, not per-day, rejected large lots — **FIXED**

**Current evidence.** `ValueAddedState.processedDayKey`/`processedTodayKgByLine` (`value-added-processing.ts:225-233`); per-day sum and `batchKg = Math.min(sourceQuantityKg, remainingKg)` (`:368-384`); proportional `consumeInventoryQuantity` (`:405-410`); counters (`:469-478`). **Fix:** none (but the proportional `consumedUnits` is fractional and feeds F-13).

## F-12 — Low: `send_to_processing` name misleads about finished-good processing — **STILL OPEN**

**Current evidence.** `src/farmbench/tools/registry/markets.ts:1363-1368`: livestock species + head count, carcass receivable collected 14 days later. Description says "Send livestock to processing", but the bare name is unchanged.

**Fix.** Rename to `send_livestock_to_processing` with a `TOOL_ARG_ALIASES` migration entry in `src/farmbench/tools/registry-types.ts`; point the description at `sell_direct`/`sell_product` for finished goods; update `lat.md/marketing-channels.md` and `lat.md/tool-catalog.md`.

---

## NEW findings (v3)

### N-1 — High: canning/freezing/curing raw inputs only partly reachable — **PARTLY FIXED**

Alias matching (`value-added-processing.ts:143-176,353-362`) plus cwt/lb→kg conversion (`:178-187`) and `process_livestock` by-products (verified probe) make the **curing** line reachable. **Canning/freezing** can in principle be fed by harvested alias crops (`harvestToInventory` sets `productId: cropId`, `unit: stand.yieldUnit` at `src/farmbench/engine/harvest.ts:332-377` / `crop-completion.ts:962-971`; potato is `cwt`, pumpkin `lb`), but this was not probe-verified and is blocked by F-13. The raw-meat `collect` path is dead (F-02), and no tool mints `produce`. **Fix:** see F-02; add tests driving all five lines with tool-produced lots.

### N-2 — High: `processHarvestLot` zeroed the source lot — **FIXED**

**Current evidence.** `src/farmbench/engine/postharvest.ts#processHarvestLot:228-247` mints a separate `${lot.id}-GRADED` lot with `quantity: keptKg > 0`, leaves the remainder on the raw lot. Probe: `L-002` 2000 kg → `L-002-GRADED` 1940 kg, 86,990c, grade A; `sell_spot` can settle it (phase E only). **Fix:** none; note the F-13 companion hazard on non-round `keptKg`.

### N-3 — High: fixed-cost/yield calibration leaves seed-1 unprofitable — **STILL OPEN**

Probe: full 365-day no-strategy advance, NAV 26,586,000c → **21,178,013c (−5,407,987c)**, cash 4,593,345c, no harness crashes. Matches v2 (~−$54k). **Fix:** external economic data + a defensible floor in `scripts/check-reference-year.ts`; no arbitrary constants.

### F-14 — Low: `lat.md` documentation drift — **NEW / open**

`lat.md/crop-operations.md#Value-added processing:51` still says "`processHarvestLot` still leaves a zero-quantity graded lot that no sale tool accepts" even though `postharvest.ts` now mints a positive-quantity graded lot (N-2). It also does not mention the fractional-quantity crash. **Fix.** Update that paragraph to describe the current implementation and cite `src/farmbench/engine/postharvest.ts#processHarvestLot` and the F-13 invariant interaction.

---

## Verification summary

| Check | Result |
|---|---|
| Non-test docs + root README read | Done; excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` |
| Orientation tools reachable | `get_value_added_status`, `get_postharvest_status`, `get_profit_levers`, `get_upcoming_obligations`: `OK` with real data |
| Tool registry | 401 tools; all stage tools present |
| Line builders + NAV | `build_postharvest_line`: −600,000c NAV (50% haircut); `build_processing_line`: 0 NAV delta (full capital) |
| Post-harvest graded lot | `process_harvest_lot L-002`: separate 1,940 kg graded lot minted |
| Raw kg lots | `process_livestock` meat-chicken 88 lb accepted by curing; `collect lamb kg` dead; milk not obtainable from freshly bought herd in short probe |
| Value-added batch | `process_value_added_batch` succeeds at engine level but mints fractional lot → dispatcher crash at phase close (F-13) |
| Finished-good cash sale | Code verified in `sell_product`/`sell_direct`; runtime blocked by F-13 |
| Shelf life | Owner-only night pass wired (`:545`); sale gate `EXPIRED_PRODUCT`; runtime blocked by F-13 |
| Specialty gates | State-derived gates and failed-lot price in code; probe signed/filed `ip_corn` successfully; settlement needs a market-priced crop lot |
| `place_limit_order` | `OK`, `fillSimulated:false`, `cashEffectCents:0` (no-op) |
| 365-day season | Completed, no crashes in no-op path, NAV −5,407,987c |
| Live model provider | Not used |
