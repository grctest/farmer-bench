# Findings and fixes

Evidence classes: **source-verified** (current tree), **committed-artifact** (committed doc/test),
**historical** (prior report only). No finding was confirmed at runtime; the dispatcher probe was not
authorized. Severity follows the prompt definitions.

Preserved prior id: **H-37-1** (from the current implementation notes). All other ids are new to
this audit (`FS-37-nn`).

---

## H-37-1 - HIGH - Lineage-specific withdrawal can be missed by the species fallback

**Status:** open (preserved id).
**Evidence (source-verified):** `src/farmbench/engine/food-safety.ts#matchingResidueHerds` lines
74-89 and `#matchingWithdrawalActive` lines 97-106. Callers that omit or incompletely resolve source
herd ids: `src/farmbench/tools/registry/w3-read-tools.ts` lines 466-474 (no ids),
`src/farmbench/tools/registry/quotes.ts#getResidueStatus` lines 841-858 (origin/top-level only, no
chain), `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` lines 495-507
(`sourceHerdId` only), `#processValueAddedBatch` lines 931-949 (`sourceHerdId` only).
**Impact:** when lineage is not fully resolved, the fallback consults
`PRODUCT_RESIDUE_SPECIES[productId]` rather than the lot's actual source species. A treated dairy
source of a `beef-calf` lot, or any `processed_*` lot with no top-level `sourceHerdId`, can be read as
withdrawal-free by readouts and secondary gates even while the primary sale gate would block it.
The same fallback over-blocks when an unrelated herd of the mapped species is treated.
**Fix:** make `matchingWithdrawalActive` require a lineage argument (no implicit species fallback)
and have every caller resolve `lotSourceHerdIds(lot, state.inventory)`; in
`finishedGoodSaleBlock`, read `batch.sourceWithdrawalUntilTick` as well. Exact symbols:
`food-safety.ts#matchingResidueHerds`, `w3-read-tools.ts#foodSafetyStatusTool`,
`quotes.ts#getResidueStatus`, `value-added-processing.ts#gradedLotSaleGate`,
`value-added-processing.ts#processValueAddedBatch`.
**Positive regression:** lot from a clean dairy herd, another dairy herd under withdrawal - sale and
status allow the clean lot (`sale-lineage` semantics, already tested for `sellLivestockProduct`).
**Negative regression:** lot whose origin herd is dairy and under withdrawal, product `beef-calf` -
`get_food_safety_status`, `get_residue_status` and the sale all report `WITHDRAWAL_ACTIVE`.

---

## FS-37-01 - CRITICAL - Harvested honey has no lineage and can never be sold

**Status:** open.
**Evidence (source-verified):** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
lines 236 and 373-390 mint the honey lot without `origin`, `seedLotId`, `harvestReport` or
`processedFromLotId`; `src/farmbench/engine/food-safety.ts#traceabilityComplete` lines 432-455 then
returns false; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` lines
759-772 refuses residue-tested untraceable lots with `TRACEABILITY_INCOMPLETE`;
`src/farmbench/tools/livestock/apiary.ts` lines 28-37 checks the honey hold for
`sell_honey`/`sell`/`trade`, but `manageBeesCore` (`registry-livestock-bees.ts` lines 170-275) has no
such action and returns `VALIDATION_ERROR`.
**Committed-artifact corroboration:** `tests/unit/runner/apiary-tools.test.ts` only sells honey after
patching `origin: { herdId: 'H-001', ... }` onto the harvested lot.
**Impact:** the apiary product loop is dead end-to-end: honey inventory accumulates, stays on NAV,
and no outlet can settle it. Any honey withdrawal/hold work is moot.
**Fix:** stamp lineage at mint in `harvestApiaryHoney` (e.g. `origin: { apiaryId, colonyId, day,
yearIndex }` or a colony-typed origin accepted by `traceabilityComplete`), or explicitly exempt
`honey_extracted` from the raw-lot lineage refusal in `sellLivestockProduct` while keeping the apiary
hold; and either implement `sell_honey` in `manageBeesCore` or remove it from the `manage_bees`
description and `apiary.ts`.
**Positive regression:** establish a colony, harvest in the evening, sell 3 lb through
`sell_product` without patching the lot - `OK`, cash posted, lot quantity reduced.
**Negative regression:** harvest during an active honey withdrawal - harvest refused
(`LABEL_VIOLATION`); after a treatment, sale refused while `honeyWithdrawalUntilTick > ticks`.

---

## FS-37-02 - HIGH - Chain duty completeness (`traceable`) is unreachable

**Status:** open (prior audit reached the same conclusion; re-derived here from current source).
**Evidence (source-verified):** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` lines 101-114
accepts only completed work orders whose `operation` equals the duty id or a duty tool name;
`LIFECYCLE_CHAINS` has 32 duties across five chains and at most 5 match `WORK_ORDER_OPERATIONS`
(`plant`, `fertilize`, `spray`, `harvest`, possibly `store_grain`); `chainAuditTraceable` requires
all duties complete and waivers never count; `verificationFieldsFor` requires `report.traceable` for
`auditReady`, and `cleanAuditCreditCents` returns the 5,000c credit only when audit-ready;
`neighbourSaleBlock` for honey requires the same flag.
**Impact:** the advertised clean-audit credit can never post, the NAV traceability producer is dead,
`get_verification_status` always lists `chain_duties`, and honey neighbour sales are permanently
refused. Committed FVI-06 asserts `traceable === true` after recording every duty, but its helper
supplies no work orders, so the assertion conflicts with current source (committed-artifact; runtime
not re-probed).
**Fix:** in `chain-audit.ts#dutyEvidenceFor`, derive evidence from the tool-result families the duty
names (operations log rows bound to completed work, treatment/withdrawal records, apiary harvest
records, verification outcomes, value-added batches) instead of work orders alone; and in
`chainAuditReport`, scope duties to active enterprise domains or year. Exact symbols:
`chain-audit.ts#dutyEvidenceFor`, `chain-audit.ts#chainAuditReport`,
`lifecycle-chains.ts#LIFECYCLE_CHAINS`, `verification.ts#verificationFieldsFor`.
**Positive regression:** perform the crop-season plant/spray/harvest duties and file their log rows - `get_chain_audit` reports those duties complete and `get_verification_status` drops them from the unmet list.
**Negative regression:** record `status: complete` for a duty with no supporting work or record - the stored row stays `missing` and `traceable` stays false.

---

## FS-37-03 - HIGH - A failed residue test is permanent and unrecoverable

**Status:** open.
**Evidence (source-verified):** `food-safety.ts#residueTestOutcome` line 263 returns any persisted
result before re-testing; `withPersistedResidueResults` is the only writer and only adds;
`food-safety-residue-lab.ts#cancelResidueTest` refuses to clear; `food-safety.ts#disposeRefusedLot`
lines 756-760 accepts only lots blocked by grade/hold/quarantine, so a residue-failed raw lot returns
`LOT_NOT_REFUSED`; `disposeExpiredFinishedGood` requires a `processed_*` batch; `scoring.ts`
`collectRawSums` keeps the lot's `valueCents` while the residue bucket only writes -500c.
**Impact:** a single failed screen condemns a raw lot forever: unsaleable at cash, donation, neighbour
and feed outlets, undisposable, still valued on NAV, and each retry docks buyer standing another 10.
**Fix:** add an explicit failed-lot disposal path (extend `disposeRefusedLot` to accept a persisted
failing `residueTestResult`, or route it through `refusedSaleDisposal`), and either allow a paid
re-test after the lot becomes traceable/withdrawal-free or document the lot as condemned and write
its book value down. Exact symbols: `food-safety.ts#disposeRefusedLot`,
`food-safety-residue-lab.ts#runResidueTest`, `scoring.ts#environmentalQualityBreakdown`.
**Positive regression:** failed lot -> `dispose_refused_lot` removes it, posts the 2,500c loss, and NAV drops by the book value; a paid re-test on a now-clean lot can pass.
**Negative regression:** a passing persisted result is never re-rolled by a re-test; a second disposal is a no-op.

---

## FS-37-04 - HIGH - `send_to_processing` skips the residue test and lot food-safety hold

**Status:** open.
**Evidence (source-verified):** `src/farmbench/tools/registry/markets.ts` `send_to_processing`
(order 66) calls `livestockSaleGate` but never calls `livestockResidueTest` or `lotFoodSafetyBlock`;
`src/farmbench/tools/livestock/registry-livestock-depth.ts` `processor_delivery` calls both
(lines 562-598).
**Impact:** the same carcass delivery is residue-screened and lot-held through one outlet but not the
other; a contaminated lot can leave through `send_to_processing`.
**Fix:** call `livestockResidueTest` and `lotFoodSafetyBlock` in the `send_to_processing` handler
before any head removal, reusing the same state-derived inputs. Exact symbol:
`markets.ts` `send_to_processing` invoke.
**Positive regression:** clean herd and clean lots - both outlets settle.
**Negative regression:** treated herd inside withdrawal or a quarantined cull lot - `send_to_processing` refuses with the same code as `processor_delivery` and moves no head or cash.

---

## FS-37-05 - HIGH - An unlisted treatment product accepts a zero withdrawal

**Status:** open.
**Evidence (source-verified):** `registry-livestock-husbandry.ts#treatLivestock` lines 1052-1077;
`livestock-husbandry.ts#assessTreatmentPrecision` lines 1224-1233 (`labelWithdrawalTicks = 0` for an
unknown product; `withdrawalTicks = requested ?? 48`).
**Impact:** `withdrawalTicks: 0` with an arbitrary product name records a zero-day withdrawal, so
the residue and sale gates treat the herd as clean immediately.
**Fix:** in `assessTreatmentPrecision`, floor an unlisted product at a published default
(`48` ticks) or refuse it (`UNKNOWN_PRODUCT`); never accept a caller value below that floor.
**Positive regression:** unlisted product with no `withdrawalTicks` - records 48 ticks and the sale is blocked for 12 days.
**Negative regression:** unlisted product with `withdrawalTicks: 0` - either refused or recorded at the floor, never 0.

---

## FS-37-06 - MEDIUM - `get_food_safety_status` lot `saleBlock` cannot report withdrawal

**Status:** open (related H-37-1).
**Evidence (source-verified):** `w3-read-tools.ts` lines 455-475; `food-safety.ts#finishedGoodSaleBlock`
lines 464-474 returns null for non-`processed_*`; `matchingResidueHerds` returns `[]` for
`processed_*` with no source ids.
**Impact:** raw lots always show `saleBlock: null`; finished goods can never show
`WITHDRAWAL_ACTIVE`. The readout understates the sale gate.
**Fix:** compute the per-lot probe (`lotWithdrawalProbe`) and publish the same block the outlet applies, including `batch.sourceWithdrawalUntilTick`. Exact symbol: `w3-read-tools.ts#foodSafetyStatusTool`.
**Positive regression:** clean dairy herd - milk lot shows `saleBlock: null`.
**Negative regression:** treated dairy herd - milk lot shows `WITHDRAWAL_ACTIVE` with the treatment id and days remaining.

---

## FS-37-07 - HIGH - Restricted-product vet script is caller-forgeable

**Status:** open.
**Evidence (source-verified):** `livestock-husbandry.ts#assessTreatmentPrecision` lines 1244-1256
accepts any non-empty `vetScriptId`; `vetScriptFor` (same file, lines 1129-1143) reads persisted
scripts but is not called by the treat path.
**Impact:** the vet-script requirement for `controlled-sedative` is satisfied by inventing a string.
**Fix:** in `treatLivestock`, resolve `vetScriptFor(state, herd.id, 'vet_visit')` and ignore/echo the
caller id; require the persisted script for `RESTRICTED_PRODUCTS`. Exact symbols:
`registry-livestock-husbandry.ts#treatLivestock`, `livestock-husbandry.ts#vetScriptFor`.
**Positive regression:** issue a real vet script (paid vet visit), then treat - allowed and the script id appears in the result.
**Negative regression:** treat a restricted product with `vetScriptId: "made-up"` - refused `VET_SCRIPT_REQUIRED`.

---

## FS-37-08 - LOW - Duplicate treatment ids within one tick

**Status:** open.
**Evidence (source-verified):** `livestock-health.ts#recordTreatment` id is
`TRT-<groupId>-<startedTick>[-suffix]`; `treatLivestock` passes no suffix. `treatmentPrecision` is
filtered by that id, so the earlier row is replaced.
**Fix:** add a persisted sequence/suffix in `treatLivestock` (or make `recordTreatment` allocate a
unique suffix).
**Positive regression:** two treatments in one round - two distinct ids, two precision rows.
**Negative regression:** a replayed identical call is deduped by the dispatcher idempotency key instead of minting a third id.

---

## FS-37-09 - LOW - Treatment history is unbounded

**Status:** open.
**Evidence (source-verified):** no pruning of `herd.treatments`; the invariant hub validates
`treatmentPrecision` but not `treatments`.
**Fix:** prune completed courses after their withdrawal plus a retention window, and add a bound in
`invariants-foundation.ts`.
**Positive regression:** hundreds of expired treatments collapse to a bounded list without changing sale math.
**Negative regression:** an active course is never pruned.

---

## FS-37-10 - MEDIUM - `sell_product` fines before the structural gate

**Status:** open.
**Evidence (source-verified):** `markets.ts` lines 1046-1081 run `residueTestAcrossLots` and persist
results before `sellLivestockProduct` runs `livestockProductGateBlock` / withdrawal / traceability.
**Impact:** a legally unsaleable lot can be fined, permanently stamped failed and docked standing.
**Fix:** run the structural gates first (or persist results only after the sale handler accepts), keeping the buyer test immediately before settlement. Exact symbol: `markets.ts` `sell_product` invoke.
**Positive regression:** sale during standstill - refused with `STANDSTILL_BLOCK`, no fine, no persisted residue stamp.
**Negative regression:** a clean lot in a legal phase still draws its buyer test and settles.

---

## FS-37-11 - MEDIUM - Residue previews disagree with the sale gate

**Status:** open (related H-37-1).
**Evidence (source-verified):** `quotes.ts#getResidueStatus` lines 841-858; `w3-read-tools.ts` lines
466-474.
**Impact:** an agent can preview "no withdrawal" and be refused at sale, or vice versa.
**Fix:** share one lot-level resolver (`lotWithdrawalProbe`) between preview, status and sale. Exact symbols: `quotes.ts#getResidueStatus`, `w3-read-tools.ts#foodSafetyStatusTool`.
**Positive regression:** preview and sale agree on a clean lot.
**Negative regression:** preview and sale both report `WITHDRAWAL_ACTIVE` for a treated source herd.

---

## FS-37-12 - MEDIUM - Residue fines escape when cash is short

**Status:** open.
**Evidence (source-verified):** `food-safety-residue-lab.ts#runResidueTest` lines 316-337 and
`registry-livestock-sales.ts` line 838 post the fine only when `cashCents >= fineCents`; no payable
accrual is posted.
**Fix:** use `payOrAccrue` (or equivalent) so the fine always books, with the shortfall in `accounts_payable`.
**Positive regression:** cash-rich farm pays the fine in cash.
**Negative regression:** cash-poor farm still carries the 30,000c liability (cash + payable legs balance).

---

## FS-37-13 - LOW - `run_residue_test` `testKind` selects nothing

**Status:** open.
**Evidence (source-verified):** `residueTestOutcome` always evaluates the residue and foreign-matter
draws; `testKind` is only echoed. Both kinds cost 1,500c.
**Fix:** either branch the outcome on `testKind` or publish a single combined screen and remove the enum.
**Positive regression:** the chosen kind reports only its own risk.
**Negative regression:** an unknown kind is refused at the boundary.

---

## FS-37-14 - MEDIUM - Processing lineage resolves only `sourceHerdId`

**Status:** open (root cause shared with H-37-1).
**Evidence (source-verified):** `value-added-processing.ts#processValueAddedBatch` lines 931-949;
`#sourceWithdrawalUntilTick` lines 604-621 scans every herd when ids are empty, regardless of species.
**Impact:** a clean milk lot can inherit an unrelated sheep's withdrawal (false block), while a
`processed_*` input with herd lineage only through `origin`/`processedFromLotId` is not probed.
**Fix:** pass `lotSourceHerdIds(source, state.inventory)` and filter `sourceWithdrawalUntilTick` by
species/lineage. Exact symbols: `processValueAddedBatch`, `sourceWithdrawalUntilTick`.
**Positive regression:** clean dairy lot with a treated sheep herd on the farm - batch books and sells.
**Negative regression:** source herd under withdrawal - batch refused `WITHDRAWAL_BLOCKED`.

---

## FS-37-15 - MEDIUM - Post-harvest grading cuts herd lineage

**Status:** open.
**Evidence (source-verified):** `postharvest.ts#processHarvestLot` lines 643-661 mint a graded lot with
`sourceLotId` only; neither `traceabilityComplete` nor `lotSourceHerdIds` follows `sourceLotId`.
**Impact:** a graded lot can read untraceable and withdrawal probes lose the herd.
**Fix:** propagate `origin`/`sourceHerdId` (or `processedFromLotId`) onto the graded lot, and teach
`lotSourceHerdIds` to follow `sourceLotId` as a bounded hop.
**Positive regression:** graded milk/meat keeps its herd lineage and withdrawal block.
**Negative regression:** a caller grade label still cannot upgrade the graded lot.

---

## FS-37-16 - MEDIUM - `sell_product` silently ignores `herdId`

**Status:** open.
**Evidence (source-verified):** `sellLivestockProduct` never reads `herdId`; herd selection is
`findIndex(species === productSpecies && head >= headRemoved)` at lines 1381-1388. The argument is
not echoed in `ignoredArgs`.
**Fix:** honour a supplied `herdId` (validate existence, species and head) or echo it as ignored. Exact symbol: `sellLivestockProduct`.
**Positive regression:** two same-species herds, sell with `herdId` - only that herd loses head.
**Negative regression:** an unknown herd id is refused `UNKNOWN_ID` rather than silently selling another herd.

---

## FS-37-17 - MEDIUM - `manage_bees action=sell_honey` is not implemented

**Status:** open.
**Evidence (source-verified):** `apiary.ts` lines 28-37; `registry-livestock-bees.ts` lines 170-275.
**Impact:** a documented action reaches a generic `VALIDATION_ERROR`.
**Fix:** implement the action by delegating to `sellLivestockProduct`, or remove the hold check and the documented action.
**Positive regression:** `sell_honey` settles like `sell_product`.
**Negative regression:** during a honey hold it refuses with `HONEY_WITHDRAWAL_ACTIVE` before cash.

---

## FS-37-18 - MEDIUM - `sell_product` is hidden on an apiary-only farm

**Status:** open.
**Evidence (source-verified):** `registry.ts#availableToolsForState` lines 1041-1078; `sell_product`
is livestock-gated, with an exception only for processed/value-added inventory. Apiary is not
`livestock`.
**Fix:** admit `sell_product` when `hasDomain(state,'apiary')` (or honey inventory) as well.
**Positive regression:** apiary-only farm sees and uses `sell_product`.
**Negative regression:** no livestock, apiary or value-added inventory - the tool stays hidden.

---

## FS-37-19 - MEDIUM - `record_chain_audit` reports the requested status

**Status:** open.
**Evidence (source-verified):** `foundation.ts` lines 1219-1229 return `status` (the normalized
caller value) while `record` may carry `missing`.
**Fix:** return `recorded.chainAudit?.records?.at(-1)?.status ?? 'missing'` and a reason when downgraded.
**Positive regression:** an evidenced duty returns `complete`.
**Negative regression:** an unevidenced duty returns `missing`, never `complete`.

---

## FS-37-20 - LOW - Chain duty rows are not year-scoped

**Status:** open.
**Evidence (source-verified):** `chain-audit.ts#chainAuditReport` lines 44-71 take the latest record per chain/duty across all years.
**Fix:** filter records to the current `yearIndex` (or report per-year completion).
**Positive regression:** last year's row no longer satisfies this year's audit.
**Negative regression:** a current-year completed row still counts.

---

## FS-37-21 - LOW - Blocking treatment id is a synthetic id

**Status:** open.
**Evidence (source-verified):** `livestock-cohorts.ts#saleGateForHerd` lines 1867-1878 build
`TRT-<groupId>-<startedTick>` while real records may carry a suffix (`-session-...`, `-copper-...`,
`-proc-...`). `observe-views.ts#withdrawalCauseView` looks the id up and returns `null` when it does
not match.
**Fix:** carry `r.id` (or the real record) through the course.
**Positive regression:** a drench-course block names the real product.
**Negative regression:** an unrelated id is never matched.

---

## FS-37-22 - LOW - Provider schema omits handler arguments for `treat`

**Status:** open.
**Evidence (source-verified):** `manage_livestock` fallback keys contain no `doseMgPerKg` and no
`weightKg`; `treatLivestock` reads `dose_mg_per_kg` and `weightKg`. The description lists only
`product, doseMlPerHead, route, withdrawalTicks`.
**Fix:** add both keys to `TOOL_ARG_KEYS_BY_NAME.manage_livestock` (or the handler surface) and describe
`vetScriptId`, `durationDays`, `animalIds`.
**Positive regression:** a native caller can express a mg/kg dose and a weight.
**Negative regression:** unknown keys still fail the ignored-argument policy.

---

## FS-37-23 - LOW - `get_food_safety_status` silently ignores `productId`

**Status:** open.
**Evidence (source-verified):** the generated schema can keep `product_id` (the description says
"products") while the handler reads only `herdId`.
**Fix:** filter lots by `productId` or echo it in `ignoredArgs`.
**Positive regression:** a product filter narrows the lot list.
**Negative regression:** an unknown product returns an empty list, not every lot.

---

## FS-37-24 - LOW - `MANAGE_LIVESTOCK_ACTIONS` is dead and incomplete

**Status:** open.
**Evidence (source-verified):** the constant has no consumer; it omits `wean`, `assess_copper_risk`
and `manage_feed_safety`, which the follow-up layer dispatches.
**Fix:** derive the published action list from the dispatch tables, or delete the constant.
**Positive regression:** every dispatchable action appears in the published list.
**Negative regression:** no action is published that no layer handles.

---

## FS-37-25 - LOW - `get_value_added_status` readout gaps

**Status:** open.
**Evidence (source-verified):** `finishedLots` filters `lot.id.startsWith('VAL-LOT-')`, so graded
post-harvest lots handled by `dispose_expired_finished_good` are absent; an expired-but-not-spoiled
batch row publishes `spoilageSharePct` but no `enablingTool`.
**Fix:** include graded lots and publish the disposal enabling tool for any expired batch.
**Positive regression:** an expired graded lot appears with its disposal tool.
**Negative regression:** a live batch is not labelled expired.
