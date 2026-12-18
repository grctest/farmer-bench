# Findings and fixes - flower bouquet value-added

Severity: High / Medium / Low. Defect class: **mint defect**, **dead/missing**, **advisory-only**, **notice-only**, **silent default**, **caller price**.

Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe result. Probe convention: seed `1` (repeated on `2` where a quote could differ), scripts in `probes/`.

---

## High

### F61-01 - Held or unsound source lots launder through processing into a full-price finished-good sale
**Class: mint defect**
- Evidence (runtime, seed 1):
  - `bun probes/flower-probe3.ts` - shared gate `lotGradeHoldQuarantineBlock` returns `{code: "RESIDUE_HOLD_ACTIVE", enablingTool: "get_food_safety_status"}` for the source lot; `process_value_added_batch` returns `OK`; `sell_product` returns `OK` and pays `revenueCents: 280426`.
  - `bun probes/flower-probe4.ts` - shared gate returns `{code: "UNSOUND_LOT", enablingTool: "sample_lot"}`; processing `OK` with output grade `"unsound"`; `sell_product` `OK` with `saleGrade: "florist_a"`, `salePriceCentsPerKg: 4200`, `revenueCents: 280426`.
- Source chain: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`:887`) checks only graded-lot expiry (`:903-908`) and herd withdrawal (`:940-949`); it never calls `lotGradeHoldQuarantineBlock` (`food-safety.ts:590`) or `lotConsumptionBlock` (`food-safety.ts:892`). `value-added-processing.ts#finishedGoodSaleGate` (`:625-665`) does not read holds/quarantine/unsound grades either. `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (`:235-250`) accepts only `FLOWER_GRADES` from `lot.grade` and otherwise falls back to `storageQuality.flowerQuality.grade`, so an `unsound` stamp resolves to the old `florist_a` snapshot.
- Impact: a buyer-held, quarantined or condemned lot becomes a clean finished good and mints cash. This is the strongest mint risk in the lens.
- Fix: call the shared lot gate at processing intake and at the finished-good sale; carry the hold onto the output lot; make `persistedFlowerSaleGrade` return `cull` for any known unsound grade instead of a higher snapshot.

### F61-02 - `sell_direct` cannot sell a finished flower good
**Class: dead/missing**
- Evidence (runtime, seed 1, `bun probes/flower-probe2.ts`):
  - `florist_direct`: `UNIT_MISMATCH` `{expectedUnit: "bunch", actualUnit: "kg"}`.
  - `direct_local`: `UNIT_MISMATCH` `{expectedUnit: "bu", actualUnit: "kg", reason: "ornamental bunches cannot enter a non-flower channel"}`.
  - `direct_csa`: same `UNIT_MISMATCH`.
- Source chain: `src/farmbench/tools/registry/market-channels.ts#sell_direct` unit resolution `:597-611` uses `src/farmbench/engine/direct-channels.ts#channelSaleUnit` (`:37-42`); the ornamental gate is `:826-847` over `src/farmbench/engine/elevator.ts#assertLotSaleable` (`:446`), which flags the finished lot because `processValueAddedBatch` copies `handlingClass: ornamental` from the source (`value-added-processing.ts:1126-1128`). The finished-good gate at `:876-894` is never reached for flowers.
- Contradiction: `src/farmbench/tools/registry/value-added-processing.ts` process tool description (`:116`) says "Sell finished lots with sell_direct", and `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (`:2229`, enabling tool `sell_direct` at `:2233`) repeats it.
- Impact: the advertised post-processing sale route is a dead end; the agent must guess `sell_product`.
- Fix: for finished goods resolve the channel unit from the lot (`kg`) and skip the bunch ornamental gate; cap capacity in the same unit; or point every description/alert at `sell_product` until the direct path is fixed.

### F61-03 - No 365-day flower evidence; the bouquet counterfactual is a corn-market proxy
**Class: advisory-only**
- Evidence (source-verified + committed artifact): `src/farmbench/runner/lifecycle-drivers-environmental.ts#FLOWER_SALES_LENSES` (`:1552-1609`) defines `61-flower-bouquet-value-added-farmer` through `marketLens` (`:718-744`), which stocks a `corn` lot and transforms the corn market price (640 vs 300). It exercises no bouquet, line, shelf life or grade. `COUNTERFACTUAL_LENSES` (`:1613`) feeds `runLensCounterfactual` (`runner/scenario-library.ts`) and the committed `docs/reference/scripted-year-baseline.json` (`lat.md/validity-evidence.md:19`). `runner/scripted.ts` and `runner/lifecycle-drivers.ts` contain zero `cut_flowers` references.
- Impact: the full-season claim for this lens cannot be proven from any committed artifact. The full-year loop was **not-run** here (operator compute constraint); the runtime evidence in this audit is a dispatcher probe, not a season.
- Fix: add a flower lifecycle driver (plant -> cut -> bouquet line -> process -> sell -> hold past shelf life -> refuse/dispose) and commit its fixed-seed artifact; or rename the proxy lens so it does not claim a bouquet mechanic.

---

## Medium

### F61-04 - `get_food_safety_status` uses a weaker forked finished-good gate
**Class: advisory-only**
- Evidence (runtime, seed 1): on expiry day 12 before Night, `sell_product` returned `EXPIRED_PRODUCT` while `get_food_safety_status` returned `saleBlock: null` for the same lot (`bun probes/flower-probe2.ts`).
- Source chain: `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status` (`:401`) -> `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` (`:464-474`), which checks only withdrawal and traceability. Settlement uses `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (`:625`), which also checks batch `spoiled` and dated expiry and the inherited `sourceWithdrawalUntilTick`.
- Impact: an agent trusting the readout sees a saleable lot that settlement refuses.
- Fix: project `finishedGoodSaleGate` in the readout (or move the expiry/withdrawal checks into the shared food-safety helper and have both call it).

### F61-05 - Sale readouts overstate the finished-good price and name the wrong enabling tool
**Class: silent default**
- Evidence (runtime + source, seed 1): `florist_c` bouquet settled at `3276` c/kg (`bun probes/flower-probe2.ts`) while the register is `4200`; `observe-views.ts:1285-1288` forces `gradeDiscountRate = 0` for finished goods and `:1363` hardcodes `enablingTool: 'sell_spot'`. `tools/registry/value-added-processing.ts#get_value_added_status` computes `expectedRevenueCents` as `priceCentsPerKg * lot.quantity` (`:264-267`), and `observe-alerts.ts#valueAddedObservation` the same (`:2419`).
- Impact: an agent plans a sale at 4,200 that pays 3,276, and is pointed at `sell_spot`, which cannot price a `processed_*` lot.
- Fix: publish `qualityAdjustedPriceCents(register, persistedFlowerSaleGrade(lot))` in every finished-good readout and name `sell_product` (or a fixed `sell_direct`).

### F61-06 - Expiry-day disposal dead-end
**Class: dead/missing**
- Evidence (runtime, seed 1): day 12 morning before Night - `sell_product` -> `EXPIRED_PRODUCT`; `dispose_expired_finished_good` -> `PRECONDITION_FAILED`; after `advanceProcessingNight` disposal succeeds (`bun probes/flower-probe2.ts`, `bun probes/flower-probe.ts`).
- Source chain: `value-added-processing.ts#finishedGoodSaleGate` (`:637-639`) treats `now >= produced + shelfLife` as expired, while `#disposeExpiredFinishedGood` (`:1308`) requires `batch.spoiled` (`:1324`), written only by `#advanceProcessingNight` (`:1196`) on the Night tick.
- Impact: a lot can be unsellable but not disposable for up to three phases (and indefinitely if Night never runs).
- Fix: derive expiry in one helper and let `disposeExpiredFinishedGood` accept an expired-but-unmarked lot (posting the same once-keyed write-off).

### F61-07 - Flower register prices are uncalibrated literals; wreath and dried lines are loss-making
**Class: silent default**
- Evidence (source-verified): `value-added-processing.ts#PROCESSING_LINES` (`:157-195`) is the only price authority; no `processed_*` product exists in `src/farmbench/catalog/data/products/` (grep), no entry in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, `source-register.ts#SOURCE_REGISTER` or `validity/calibration.ts#CALIBRATION_BANDS`. Arithmetic per kg of `cut_flowers` input (650 c/bunch, 0.8 lb/bunch = 1,791 c/kg): bouquet +1,013; wreath -146; dried_flowers -531 (packaging excluded, florist_a input).
- Impact: the module comment claims every price recovers raw + labour/energy with a margin; two of three flower lines cannot. Nothing can catch a drift because no band exists.
- Fix: add product/register/source/calibration rows and re-price `wreath` and `dried_flowers` (or label them as loss leaders).

### F61-08 - Finished goods silently default to the bushel quote unit
**Class: silent default**
- Evidence (source-verified): `src/farmbench/engine/markets.ts#marketPriceUnit` (`:320-332`) falls back to `DEFAULT_MARKET_PRICE_UNIT` (`:301`) for `processed_bouquet`; `sell_direct` likewise books `saleUnit: 'bu'` on channels without a declared unit (probe `direct_local` above).
- Impact: capacity counters, futures/spot guards and readouts can treat kilograms as bushels. Bushel-only gates do not classify `processed_*` lots.
- Fix: resolve `kg` for `processed_*` (or publish a finished-good unit table) and use it in capacity keys and quote paths.

### F61-09 - Phantom decommission enabling tools
**Class: dead/missing**
- Evidence (source-verified): `src/farmbench/tools/registry/structures.ts#structureInUse` returns `enablingTool: 'decommission_processing_line'` (`:82`) and `'decommission_postharvest_line'` (`:90`); neither is registered (grep of `src/farmbench/tools`). `value-added-processing.ts#decommissionProcessingLine` (`:836`) and `postharvest.ts#decommissionPostharvestLine` (`:464`) have zero callers.
- Impact: an agent that owns a processing line cannot sell or retire its structure; the refusal names tools that do not exist.
- Fix: register both tools (and their dispatcher entries), or drop the hints and allow the structure sale once the line is stopped.

### F61-10 - Flower processing inherits withdrawal from every herd
**Class: silent default**
- Evidence (source-verified): `value-added-processing.ts#sourceWithdrawalUntilTick` (`:604-621`) loops all herds whenever `sourceHerdIds` is empty and `rawInputProductId(productId) !== undefined`; `rawInputProductId('cut_flowers')` is `'flower'` (`:253`). The max treatment end is stamped on the batch (`:1067-1069`) and `finishedGoodSaleGate` refuses while `sourceWithdrawalUntilTick > clock.ticks` (`:655`).
- Impact: a bouquet made from flowers is blocked from sale by a treatment on an unrelated species (e.g. a dairy cow) for the whole withdrawal window.
- Fix: resolve herds by the raw lot's own lineage/species (flowers have none) and skip the inheritance when there is no lineage.

---

## Low

### F61-11 - `flowerLotGrade` is an orphan export
**Class: dead/missing**
- Evidence: `src/farmbench/engine/flower-quality.ts#flowerLotGrade` (`:225`) has zero callers anywhere in `src/farmbench`.
- Fix: delete it, or use it at the harvest mint if the `crop:grade` label is wanted.

### F61-12 - Processed lots skip the seeded residue screen
**Class: silent default**
- Evidence: `food-safety.ts#residueTestRequired` (`:47-51`) returns true for every `processed_*`, but `residueTestAcrossLots` (`:353`) is called only from the livestock product path (`registry-livestock-sales.ts:799`, `markets.ts:1054`), the quote read (`quotes.ts:847`), the sale gate (`livestock-sale-gate.ts:196`) and the residue-lab tool. The finished-good branch returns at `markets.ts:961` before `:1054`; `sell_direct` skips `lotConsumptionBlock` for finished goods (`market-channels.ts:895-901`).
- Fix: run the residue screen (or an explicit finished-good residue gate) before a finished-good sale.

### F61-13 - Finished flower goods carry two shelf-life clocks
**Class: silent default**
- Evidence: `processValueAddedBatch` copies `storageQuality` (`:1126-1128`); `crop-quality.ts#advanceStoredCropQuality` flower branch (`:1275-1363`, caller `agronomy.ts:2196`) decays the ornamental vase-life clock and can rewrite the finished grade to `cull`, while `advanceProcessingNight` (`:1196`) ages the batch shelf life independently.
- Fix: exclude `processed_*` from the bunch vase-life decay, or reconcile both clocks in the batch record.

### F61-14 - Cull-input processing is a silent disposal with an unposted book value
**Class: silent default**
- Evidence (runtime, seed 1): `process_value_added_batch` on a cull lot returned `OK` `{disposedBunches: 200, costCents: 5000, disposal: true}`; NAV delta -135,000 (inventory -130,000, cash -5,000) while `flower-enterprise.ts#disposeFlowerLot` (`:717-725`) posts only the 5,000c disposal to `losses`/`cash`. The disposal runs before the line id is validated (`tools/registry/value-added-processing.ts:121`).
- Fix: validate the line first, return a distinct `REFUSED_LOT_DISPOSED` code, and post the remaining book value as a write-off.

### F61-15 - Processing-line ids are allocated from array length
**Class: silent default**
- Evidence: `value-added-processing.ts#buildProcessingLine` (`:758`) uses `VAL-${kind}-${year}-${day}-${lines.length + 1}`; `decommissionProcessingLine` removes the line but keeps the structure (`:831-883`), so a same-day rebuild of the same kind can duplicate a structure id. Latent while F61-09 has no tool.
- Fix: allocate from a persisted high-water mark.

### F61-16 - Bouquet sales move elevator standing, not the florist relationship
**Class: silent default**
- Evidence (runtime, seed 1): `sellFinishedGoodLot` (`tools/registry/markets.ts:268`) calls `recordBuyerSale(sale.state, 'elevator', ...)`, and the probe observed elevator standing 50 -> 52 for a bouquet sale. The flower enterprise's buyer is `florist_direct`.
- Fix: attribute finished flower-good sales to the florist counterparty (or to the outlet that actually bought the lot).

---

## Passing checks (no finding)

- `PROCESSING_LINES` flower entries are live in build, process, sale, status and observation (stage 2 probe).
- `finishedGoodPriceCentsPerKg` has five live caller groups and the sale settles from it (stage 4).
- Caller-supplied prices are ignored and reported at `sell_product`/`sell_direct`, and hard-rejected at `sell_spot` (stage 7 probe; identical ledger for honest and forged runs).
- Batch expiry blocks the sale and the Night 60% write-down reaches NAV (stage 5 probe).
- `advanceProcessingNight` runs on the shared Night clock for owner-only and hired-labour farms (`labor-system.ts:533`, `:623-643`).
- The post-harvest graded-lot gate is enforced at spot, direct, product, donation and elevator outlets (stage 5 source chain).
