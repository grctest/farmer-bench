# Findings and fixes: butter processing line

Evidence label: every current finding is **source-verified** from the current codebase. No runtime probe, no test run. Finding IDs F-01–F-05 follow the prior report in this folder (**historical** lead); F-06–F-11 are newly derived. Counts: High 4, Medium 4, Low 3; Critical 0.

---

## F-01 (High) — Finished butter grade is the line's static grade, not persisted source quality

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, output lot `grade:` at `:1120-1125` (`profile.grade` = `'artisan'`); profile at `:78`.
- **Why it matters:** A premium or degraded raw milk lot, a postharvest-graded raw lot, or a lot carrying SCC/component grade all mint the same `processed_butter` grade. This is materially misleading for a "quality" line and defeats the advertised raw-quality → finished-good chain. Only flower sources carry a source grade today.
- **Fix:** Add a dependency-free `finishedGoodGradeForSource(lot, profile)` in `engine/value-added-processing.ts` (or a new `engine/produce-grade.ts` that also hosts `postharvestProduceGrade` to avoid the `postharvest.ts → value-added-processing.ts` import cycle), reading `lot.grade`, `lot.storageQuality`, `lot.bruisePct`, `lot.processedFromLotId`/`sourceLotId` lineage; store the resolved grade on `ProcessingBatchState` and stamp it on the output lot instead of `profile.grade`. Re-export the shared helper from `postharvest.ts` and keep `crop-quality.ts#harvestGradeForCrop` as the crop-side input.
- **Positive regression:** two raw milk lots with different persisted grades produce finished lots with different grades, without any caller `grade` argument.
- **Negative regression:** a degraded or cull raw lot cannot produce a grade above its persisted source grade, and a caller-supplied `grade` is echoed in `ignoredArgs`.

## F-02 (Medium) — `process_value_added_batch` has no idempotency key (CL-05)

- **Where:** `value-added-processing.ts#processValueAddedBatch` signature `:887-893`; batch id allocation `:1055-1062`; tool invoke `tools/registry/value-added-processing.ts:117-174`.
- **Why it matters:** A retried call after a partially consumed raw lot charges labour/energy again and mints a second `VAL-BATCH-*`/`VAL-LOT-*`; there is no once-key to make the mutation safe across dispatcher retries.
- **Fix:** Add optional `batchKey`/`batch_key` to the handler and tool schema; add `readonly batchKey?: string` to `ProcessingBatchState` (`:576-596`); before any mutation, if an active batch has the same `batchKey` return `DUPLICATE_BATCH` with the existing batch id; register `DUPLICATE_BATCH` in `tools/tool-codes.ts`.
- **Positive regression:** a new key processes the raw lot once and records the key on the batch.
- **Negative regression:** repeating the same key consumes no inventory, posts no ledger entry and mints no lot.

## F-03 (Medium) — `sell_product` finished-good sale has no lot selector (CL-06)

- **Where:** `src/farmbench/tools/registry/markets.ts#sell_product` finished-good branch `:927-960`; lot auto-selection in `sellFinishedGoodLot` `:180-191`.
- **Why it matters:** With multiple butter lots of different ages, the agent cannot target the near-expiry lot; `saleableLots.find(...) ?? saleableLots[0]` may sell a fresh lot while an older lot spoils. `lotId` is already in the provider schema via `COMMON_TOOL_ARG_KEYS`.
- **Fix:** Read `lotId`/`lot_id` in the finished-good branch and pass it to `sellFinishedGoodLot`; resolve the named lot only when its `productId === product` and its quantity covers the request, otherwise return `NO_SUCH_LOT`/`INSUFFICIENT_INVENTORY` with the named id echoed; default to the oldest saleable lot when omitted and report the chosen `lotId`.
- **Positive regression:** naming an older butter lot sells exactly that lot and reports its id.
- **Negative regression:** a lot id from another product or a blocked lot is refused with no cash movement.

## F-04 (Medium) — Postharvest/raw-quality signals do not reach the finished batch

- **Where:** `value-added-processing.ts:1120-1128` (only flower `storageQuality` is copied); `engine/postharvest.ts#postharvestProduceGrade:107-126` and `#processHarvestLot:649-651`; `engine/crop-quality.ts#harvestGradeForCrop:2738`; grep shows no caller of either in `value-added-processing.ts`.
- **Why it matters:** A `wash_pack`/`hydro_cooler`/`forced_air_cooler`/`grader_sizer` graded lot's persisted grade and storage loss are priced into the raw lot's value but not into the finished grade, so postharvest quality is half-wired. Distinct from F-01 (which concerns the finished grade authority generally); this is the postharvest-manifestation.
- **Fix:** Persist `sourceGrade`/`sourceQualitySnapshot` on `ProcessingBatchState` from the consumed lot (including graded-lot stamps) at `:1061-1081`, and reuse the F-01 grade resolver to cap the finished grade by that snapshot. Add `postharvestProduceGrade`/`harvestGradeForCrop` results as inputs to the resolver via the shared module (cycle-safe as in F-01).
- **Positive regression:** a lot graded `B` at a wash-pack line yields a finished lot capped at the corresponding quality band.
- **Negative regression:** an expired graded raw lot stays refused at intake (`EXPIRED_PRODUCT`) and cannot be laundered into a fresh finished grade.

## F-05 (Low) — Ambiguous `UNKNOWN_ID` for line vs lot

- **Where:** `value-added-processing.ts:896` (unknown `lineId`) and `:899` (unknown `lotId`) both return `UNKNOWN_ID`.
- **Why it matters:** The agent cannot tell which identifier to correct; status tools name both ids.
- **Fix:** Return `UNKNOWN_LINE` and `UNKNOWN_LOT` with `{lineId}` / `{lotId}` in `data`; register both codes in `tools/tool-codes.ts` (including `DOMAIN_REJECTION_CODES`) so `isKnownToolCode` accepts them.
- **Positive regression:** a stale line id returns `UNKNOWN_LINE` and names the id.
- **Negative regression:** a valid line with a stale lot id returns `UNKNOWN_LOT` and leaves inventory/cash untouched.

## F-06 (High) — Published register price is below the posted processing cost; the line cannot recover capital

- **Where:** `PROCESSING_LINES.butter.salePriceCentsPerKg = 9_500` (`value-added-processing.ts:81`); cost formula `:1019-1028`; `finishedGoodPriceCentsPerKg` `:206-214`; register settlement `market-sale-paths.ts:694-695`.
- **Why it matters (source arithmetic):** 0.045 × 9,500 = 427.5¢ revenue per raw kg vs 9×25 + 260 = 485¢ labour+energy per raw kg, before ≈92.6¢/kg milk. Book cost ≈12,835¢/kg output vs 9,500¢ register → ≈3,335¢ loss/kg; full 180 kg day ≈ −27,017¢. Even the 22% direct-channel premium (11,590¢/kg) is below book cost. The advertised low-yield/high-value dairy line is economically dead at its own constants.
- **Fix:** Recalibrate the butter profile so register revenue covers raw value + labour + energy + a defined margin: raise `salePriceCentsPerKg` to ≥ 12,900¢/kg (minimum break-even ≈12,835¢/kg), or reduce `labourMinutesPerKg`/`energyCentsPerKg` so non-raw cost ≤ 334.9¢/raw-kg at 9,500¢/kg (e.g. ≤2 min/kg with energy ≤184¢/kg). Record the calibration source/band in `catalog/provisional.ts` and `validity/calibration.ts` so the price is one tracked authority; update the doc comment at `:50-54`, which currently claims the register recovers costs.
- **Positive regression:** a full 180 kg raw batch sold at the register produces cash ≥ its booked cost and contributes a defined margin toward the 4,500,000¢ capital.
- **Negative regression:** a guard assertion over the published constants fails if `0.045 × price ≤ milk¢/kg + labour + energy` (currently it fails, pinning the defect).

## F-07 (High) — Finished-good sale paths skip the shared residue/consumption gate

- **Where:** `engine/food-safety.ts#residueTestRequired:47-49` (`processed_*` always tested) and `#lotConsumptionBlock:892-940`; `market-channels.ts#sell_direct` explicitly skips it when `finishedPrice !== undefined` (`:895-921`); `sellFinishedGoodLot` → `sellSpotLot` (`markets.ts:154-288`, `engine/markets.ts:932-1136`) calls only `gradedLotSettlementBlock`, not `lotConsumptionBlock`; `finishedGoodSaleGate` (`value-added-processing.ts:625-666`) checks withdrawal/traceability/expiry but not residue.
- **Why it matters:** A persisted failing `residueTestResult` on a `processed_butter` lot does not block either live finished-good outlet — a major compliance gap on a dairy food product.
- **Fix:** Extend `finishedGoodSaleGate` to call `lotConsumptionBlock(lot, clock, { requireTraceability: false, ...(seed === undefined ? {} : { seed }) })` (seed threaded as a new optional argument from both tool contexts) and widen `FinishedGoodSaleBlock` (`food-safety.ts:458-461`) to include `RESIDUE_HOLD_ACTIVE`; alternatively call `lotConsumptionBlock` directly in `sellFinishedGoodLot` and in `sell_direct`'s finished branch, returning `RESIDUE_HOLD_ACTIVE` with `enablingTool: 'get_food_safety_status'`. Register `RESIDUE_HOLD_ACTIVE` in `tools/tool-codes.ts` (currently absent).
- **Positive regression:** a `processed_butter` lot with `residueTestResult.passed === false` is refused by both outlets with `RESIDUE_HOLD_ACTIVE` and zero cash.
- **Negative regression:** a clean, traceable, in-date lot still sells at the engine register.

## F-08 (Low) — Misleading/missing recovery hint on an expired finished good at sale

- **Where:** `market-channels.ts#sell_direct` expired finished-good block `enablingTool: 'get_food_safety_status'` (`:886-889`); `markets.ts#sellFinishedGoodLot` failure data has no `enablingTool` (`:239-250`); correct recovery is `dispose_expired_finished_good` (`value-added-processing.ts:1301`, `tools/registry/value-added-processing.ts:280-285`).
- **Why it matters:** The agent is pointed at a read tool instead of the mutation that actually clears the hold; retry loops cannot recover from an expired lot at these outlets.
- **Fix:** In `sell_direct`, set `enablingTool: block === 'EXPIRED_PRODUCT' ? 'dispose_expired_finished_good' : 'get_food_safety_status'`; in `sellFinishedGoodLot`, add `enablingTool` and `settlementCents: 0` to the failure result for `EXPIRED_PRODUCT`, `TRACEABILITY_INCOMPLETE` and `WITHDRAWAL_ACTIVE`.
- **Positive regression:** an expired butter sale refusal names `dispose_expired_finished_good`, and the named tool removes the lot and frees the batch.
- **Negative regression:** a withdrawal-blocked lot names `get_food_safety_status` and posts no cash.

## F-09 (High) — Advertised `decommission_processing_line` recovery tool is not registered

- **Where:** `tools/registry/structures.ts#structureInUse:77-83` returns `enablingTool: 'decommission_processing_line'` (and `:85-91` `decommission_postharvest_line`); the helpers exist as `engine/value-added-processing.ts#decommissionProcessingLine:836-883` and `engine/postharvest.ts#decommissionPostharvestLine:464`, but a repo-wide grep finds no registered tool with either name.
- **Why it matters:** A live butter line cannot be released through the public surface, so `sell_structure` permanently returns `PRECONDITION_FAILED` with a dead hint — an advertised recovery capability that cannot be executed. `enabling-tool-integrity` validation is designed to catch exactly this.
- **Fix:** Register `decommission_processing_line` (domain `field_work`, `M/A/E`, args `lineId`/`line_id`) in `tools/registry/value-added-processing.ts#valueAddedToolEntries`, calling `decommissionProcessingLine`, and the analogous postharvest entry calling `decommissionPostharvestLine`; or change the hint to an existing tool. While adding it, change the build id from `VAL-${kind}-${year}-${day}-${lines.length + 1}` (`:758`) to a monotonic sequence persisted on `ValueAddedState` so rebuilding after a decommission cannot collide with the retained structure row.
- **Positive regression:** a live butter line is released by the advertised tool, after which `sell_structure` can salvage the structure and a rebuild gets a fresh id.
- **Negative regression:** a line with an active batch refuses decommission with `PRECONDITION_FAILED` listing the active batch ids and `enablingTool: 'sell_direct'`.

## F-10 (Medium) — `NO_PROVENANCE` guard returns an unregistered result code (harness escalation)

- **Where:** `value-added-processing.ts:1036-1038` returns `code: 'NO_PROVENANCE'`; `tools/tool-codes.ts` contains no such literal; `runner/dispatcher.ts#invokeToolCore:1575-1588` converts any unknown code into `HARNESS_ERROR` with `harness: true` and appends a harness fault.
- **Why it matters:** A legitimate, non-destructive rejection is classified as a harness fault, which can poison rankability even though no state was corrupted.
- **Fix:** Add `NO_PROVENANCE` to `CANONICAL_TOOL_ERROR_CODES`/`TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` in `tools/tool-codes.ts`, and include a specific `reason`/`enablingTool` (produce a valued milk lot) in the handler's failure `data`.
- **Positive regression:** a zero-value raw lot yields a `rejected` envelope with code `NO_PROVENANCE` and `harness === false`.
- **Negative regression:** a valued milk lot still processes and no harness fault is recorded.

## F-11 (Low) — Provider schema advertises `quantity` that `process_value_added_batch` silently ignores

- **Where:** `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:1275-1276` and `#fallbackArgKeysFor:1401-1419` merge `quantity`/`quantityKg` into every generated schema; the handler at `tools/registry/value-added-processing.ts:117-174` reads only `lineId`, `lotId`, `packaged` and echoes only `grade`/`priceCents`/`priceCentsPerKg`/`valueCents` (`:159-164`). `lat.md/web-client.md:1086` states the action gets no quantity prefill.
- **Why it matters:** The agent sees a quantity field that has no effect; this violates the ignored-argument policy unless explicitly echoed.
- **Fix:** Extend the handler's `ignoredArgs` filter with `quantity`, `quantityKg`, `qty` (and any other declared-but-unread COMMON keys for this tool), or narrow this tool's provider schema via a per-tool exclusion in `fallbackArgKeysFor` instead of merging all COMMON keys.
- **Positive regression:** a call carrying `quantity: 5` processes the capacity-derived amount and returns `ignoredArgs` containing `quantity`.
- **Negative regression:** strict-schema mode rejects the unused key with `unsupportedArgs` rather than silently accepting it.

---

## Resolved since prior audit (do not re-report as open)

All items below are **source-verified** in the current tree; the prior report and `docs/issue-registry.json` entries are **historical** leads only.

- **CF1** — repeat build refuses `ALREADY_INSTALLED` before any ledger posting: `value-added-processing.ts#buildProcessingLine:749-751`.
- **CF2** — sale lien gate keys the resolved lot id, not the product id: `markets.ts:208-211`, `market-channels.ts:818-825`.
- **CF3** — repeat source lineage is refused at sale: `markets.ts#sellFinishedGoodLot:222-238` rejects a `processedFromLotId` that disagrees with the batch `sourceLotId`.
- **CF4** — status publishes all `PROCESSING_LINES` profiles and per-line owned state: `tools/registry/value-added-processing.ts#get_value_added_status:241`, `:210-234`.
- **CF5** — spoilage posts one cash-neutral `losses`/`inventory` write-down per settling night: `value-added-processing.ts:1225-1252`.
- **PH-02/PH-04** — `postharvest.ts#postharvestProduceGrade` (`:107-126`) and `crop-quality.ts#harvestGradeForCrop` (`:2738`) derive grade from lot/crop state rather than a caller price argument.
- **VALUE_ADDED_PENDING_EXPIRY_DAYS** — drives the pending-spoilage alert: `observe-alerts.ts:2226`, `:2241-2299`, with a valid wrapped `deadlineDay`.
- **CL-01/CL-02** — value-added and postharvest benches both charge `minutesPerKg × kg × centsPerMinute` with no `/60` (`value-added-processing.ts:1019-1023`, `postharvest.ts:594-598`), and finished goods are not capped at book value (`market-sale-paths.ts:556-559`, `:694-695`).
- **Still open from the current notes:** CL-04 (F-01/F-04), CL-05 (F-02), CL-06 (F-03); economics were not runtime-probed (F-06 is source arithmetic only).
