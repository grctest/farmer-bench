# Findings and fixes — value-added goods farmer

**Verdict: READY-WITH-GAPS.** Finished goods have a real engine price and real spoilage rejection:
`build_processing_line` → `process_value_added_batch` → `sell_product` posts cash and moves buyer
standing, and an expired lot is refused with `EXPIRED_PRODUCT` before cash. The gaps below are
ordered by how much they can mislead or cost an AI agent in one 365-day run.

## F1 [High] A quarantined raw lot can be processed and the finished good sold

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`:887-1190`)
  never calls `lotGradeHoldQuarantineBlock`; `#finishedGoodSaleGate` (`:625-666`) checks expiry,
  traceability and withdrawal but not hold/quarantine. The quarantine writer is
  `src/farmbench/engine/dairy-operations.ts#createDairyProductSpill` (`:1641-1698`, stamp at `:1687`).
- **Live-caller chain:** `createDairyProductSpill` → milk lot `quarantined: true` →
  `process_value_added_batch` (`tools/registry/value-added-processing.ts:108-176`) →
  `processValueAddedBatch` → output lot without the stamp → `sell_product` →
  `sellFinishedGoodLot` (`tools/registry/markets.ts:154-288`) → `sellSpotLot` → cash.
- **Why:** the lawful cure (`clean_dairy_product_spill`) is bypassed and the condemned milk becomes
  cash.
- **Evidence (runtime-probed):** `PROBE quarantine-laundering` — processing `OK`, output
  `quarantined: false`, sale `OK`, `cashDelta 112,200c`.
- **Fix:** at intake, call `lotGradeHoldQuarantineBlock(source, clock)` and refuse with its code;
  carry `quarantined`/`refusalReason` onto the finished lot and add the same check to
  `finishedGoodSaleGate` and `sellFinishedGoodLot`.

## F2 [High] The butter line is structurally loss-making at its published values

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.butter` (`:70-82`).
- **Why:** revenue per input kg is `0.045 × 9,500 = 427.5c`; variable cost is
  `9 min × 25c/min + 260c = 485c`. The line loses 57.5c per input kg even with free milk, and at
  180 kg/day it loses 10,350c/day before raw input. The table's own comment (`:49-54`) claims each
  price recovers raw + labour/energy with a modest margin.
- **Evidence (runtime-probed):** `PROBE line-economics` butter row
  (`revenuePerInputKg 427.5`, `variableCostPerInputKg 485`, `marginBeforeRawInput -57.5`).
- **Fix:** recalibrate `salePriceCentsPerKg`, `yieldRatio` or costs so the line breaks even at the
  catalog raw-milk value; add a calibration band so the invariant is enforced.

## F3 [Medium] The finished-good sale opportunity is pruned out of the observation and misroutes to `sell_spot`

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` sets
  `enablingTool: 'sell_spot'` for every saleable lot (`:1363`); `observe-views-slices.ts` caps rows at
  `SALES_SLICE_LIMIT = 4` (`:41`) and prunes to `SALES_SLICE_CHAR_BUDGET = 900` (`:48`, order
  `:51-69`); `markets-tool-sell-spot.ts#sellSpotToolEntries` has no finished-good branch and
  refuses at `:280-286`.
- **Why:** an agent cannot see that a finished lot is saleable, and if it does see the row it is
  pointed at a tool that always refuses finished goods.
- **Evidence (runtime-probed):** `PROBE sale-opportunity` (bounded sales keys `["credentials"]`;
  unbounded ids `L-001..L-004`; isolated row `enablingTool sell_spot`, `netQuote 8500`,
  `spotQuote 0`) and `PROBE sell-spot-finished-good` (`INVALID_SALE: no current spot quote`).
- **Fix:** add a dedicated finished-good slice with `enablingTool: 'sell_product'` (alternate
  `sell_direct`), exclude `processed_*` lots from the spot slice, and add a `value_added_sale`
  profit opportunity.

## F4 [Medium] Processing-line capital is a one-way door; the refusal names a tool that does not exist

- **Where:** `src/farmbench/tools/registry/structures.ts#structureInUse` (`:51-83`) refuses with
  `enablingTool: 'decommission_processing_line'` (`:82`), but no such tool is registered.
  `src/farmbench/engine/value-added-processing.ts#decommissionProcessingLine` (`:836-883`) has no
  live caller in `src/`. The post-harvest twin (`structures.ts:90`,
  `postharvest.ts#decommissionPostharvestLine:464`) has the same hole.
- **Why:** once a line is built its structure can never be sold, the six-line cap is permanent, and
  the agent follows a phantom hint.
- **Evidence (runtime-probed):** `PROBE line-exit` — `sell_structure` `PRECONDITION_FAILED` with
  `enablingTool decommission_processing_line`; invoking that tool returns `NOT_FOUND` (canonical
  alias of `UNKNOWN_TOOL`, `tool-codes.ts:65`).
- **Latent bug:** `buildProcessingLine` allocates `VAL-${kind}-${year}-${day}-${lines.length + 1}`
  (`:758`); if a removal tool were added, a rebuild after removal could duplicate a live structure
  id.
- **Fix:** register the decommission tools (or decommission inside `sell_structure`), and allocate
  line ids from a persisted high-water mark.

## F5 [Medium] Expired goods cannot be disposed of until the Night pass, and outlets name different recovery tools

- **Where:** `value-added-processing.ts#disposeExpiredFinishedGood` requires `batch.spoiled`
  (`:1324`); only `#advanceProcessingNight` (`:1196-1305`) sets it. Recovery hints:
  `sell_product` names none (`markets.ts:239-250`); `sell_direct` names `get_food_safety_status`
  (`market-channels.ts:876-894`); specialty and the Night limit path name
  `process_value_added_batch` (`markets-specialty.ts:962-979`, `market-system.ts:1611-1623`);
  the community outlet names `dispose_expired_finished_good` (`community.ts:414-439`).
- **Why:** between expiry and Night the lot is unsaleable but not disposable; the status readout
  shows `spoilageSharePct 60` without an enabling tool in that window.
- **Evidence (runtime-probed):** `PROBE expired-and-dispose` — sale `EXPIRED_PRODUCT` (cash 0),
  dispose `PRECONDITION_FAILED`, `batchSpoiledBeforeNight false`; after Night dispose `OK`,
  `−2,500c`.
- **Fix:** accept `expired || spoiled` at disposal (posting the write-down when Night has not run),
  and standardise `enablingTool: 'dispose_expired_finished_good'`.

## F6 [Medium] `sell_direct` pays book value, not the published finished-good price

- **Where:** `src/farmbench/tools/registry/market-channels.ts` passes `valueCents` into
  `settledLotPriceCents` for non-flower finished goods (`:1204-1222`);
  `market-sale-paths.ts#settledLotPriceCents` returns
  `min(book value per unit, grade-adjusted market)` (`:681-708`). `sellFinishedGoodLot` pays the
  register price (`markets.ts:251-267`).
- **Why:** the channel premium is capped by book value, so `sell_direct` pays **less** than the flat
  `sell_product` outlet for the same lot. The tool description still promises a premium
  (`market-channels.ts:471`).
- **Evidence:** probe book value 110,400c / 13.2 kg = 8,363.6c/kg < 8,500c register; the direct
  quote at a 22% premium is capped to 8,364c/kg (source-verified, `settledLotPriceCents` cap).
- **Fix:** pass `bookValueIsCostBasisOnly: true` for finished goods, or cap against the register
  instead of the booked cost.

## F7 [Medium] The finished-good price register has no provenance or calibration

- **Where:** `value-added-processing.ts#PROCESSING_LINES` (`:56-196`). No matching rows exist in
  `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`,
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` or
  `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`.
- **Why:** the prices are engine literals with no source, tolerance or band; the code comment says
  they are provisional but nothing tracks them as such, unlike fish/honey/grain values. The line
  spread (F2, [02-lines.md](02-lines.md)) cannot be checked against a guardrail.
- **Evidence (source-verified):** grep of all three registers returns no value-added line id.
- **Fix:** move the register into catalog data or `PROVISIONAL_REGISTER` with `sourceId`s, and add a
  `CALIBRATION_BANDS` entry per line.

## F8 [Low] `sell_product` silently ignores advertised `unit`/`lotId` arguments

- **Where:** `markets.ts:918-960`; `unit` and `lotId` come from `COMMON_TOOL_ARG_KEYS`
  (`input-schema-fallbacks.ts:1215-1217`, `:1273`) but are neither read nor echoed in the
  finished-good branch.
- **Why:** an agent that asks for `lb` is settled in the lot's kg, and an agent that names a lot may
  receive another lot of the same product, with no `ignoredArgs` entry — contrary to the
  ignored-argument policy (`lat.md/tool-domains.md` § *Ignored argument policy*).
- **Fix:** echo both keys in `ignoredArgs`, or honour `lotId` (select that lot) and accept `unit`
  only when it equals `lot.unit`.

## F9 [Low] Non-flower finished-good grades are stamped but never priced

- **Where:** the output lot gets `profile.grade` (`value-added-processing.ts:1120-1125`), but
  `sellFinishedGoodLot` applies a grade haircut only to flower goods (`markets.ts:199-207`).
- **Why:** `artisan`, `preserved`, `cured`, `frozen` look like quality signals but have no cash effect.
- **Fix:** either apply a bounded grade multiplier on those outlets or stop writing a grade that
  implies quality.

## F10 [Low] `TRACEABILITY_INCOMPLETE` is reported as `RESIDUE_REJECTED`

- **Where:** `markets.ts:239-250` maps every non-withdrawal, non-expiry block to `RESIDUE_REJECTED`.
- **Why:** an agent fixing the wrong thing (residue) wastes rounds when the real issue is a missing
  batch/origin chain.
- **Fix:** pass the block code through.

## F11 [Low] Collateral valuation ignores finished-good spoilage

- **Where:** `src/farmbench/engine/lender.ts#collateralOutletLotDecision` (`:205-235`) checks only
  `lotGradeHoldQuarantineBlock`, not `finishedGoodSaleGate`.
- **Why:** an expired finished good can still be pledged at book value and support borrowing, even
  though it can never be sold.
- **Fix:** consult the finished-good gate in collateral valuation.

## Verified working

- `PROCESSING_LINES` is the live table for yields, costs, capacity, shelf life and prices; every
  field has a consumer ([02-lines.md](02-lines.md)).
- `finishedGoodPriceCentsPerKg` has live callers in five modules and settles the `sell_product`
  price ([03-price-helper.md](03-price-helper.md)).
- `sell_product` is registered, admitted without livestock when value-added stock/lines exist,
  consumes a real lot and posts cash; buyer standing moves (probe: 50 → 52).
- `EXPIRED_PRODUCT` refuses an expired lot before cash at every cash outlet (probe: cash delta 0).
- Caller price and grade never reach settlement (probe: `ignoredArgs ["priceCentsPerKg","grade"]`,
  settled at 8,500c/kg).
- The Night write-down and paid disposal post balanced entries and remove the lot and batch.
