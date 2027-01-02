# Findings and fixes — canning line

Re-derived from the current source tree on 2026-12-29. All findings are `source-verified`; no runtime probe was executed.

Ranking uses the audit scale: Critical (core-loop blocker, corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## F-01 — High — Advertised sugar-beet canning input is dead on tonne lots

**Evidence (source-verified).** `PROCESSING_LINES.canning.inputAliases` explicitly lists `sugar_beet` (`src/farmbench/engine/value-added-processing.ts:88-120`). Sugar beet harvest lots are booked in `unit: 't'` (catalog `base_price.unit` and `yield_ceiling.unit` in `src/farmbench/catalog/data/crops/sugar_beet.json:61-66`; the tonne root-lot path is exercised by `tests/unit/agent-readiness-wave-c.test.ts:216-243`). `rawLotQuantityKg` only maps `kg`, `lb`, `cwt`, and flower bunches (`src/farmbench/engine/value-added-processing.ts:252-286`), so a tonne lot resolves to quantity 0 and `processValueAddedBatch` returns `INVALID_QUANTITY` at `value-added-processing.ts:1000-1003`. The advertised input is therefore unreachable for the only real crop that uses tonnage.

**Fix.** Extend `RAW_UNIT_KG` in `rawLotQuantityKg` with `t: 1000` and `short_ton: 907.18474` (or delegate to `tonnesToKilograms` / `shortTonsToKilograms` in `src/farmbench/core/units.ts`). Keep the unknown-unit zero fallback. Add unit coverage for every `canning` input alias with its catalog lot unit.

**Regression.** Positive: build the line, add a `sugar_beet` lot with `unit: 't'`, call `process_value_added_batch`, expect `OK`, an output `processed_canning` kg lot and positive output kg. Negative: add a lot with an unsupported unit (`bu` or a typo) and expect `INVALID_QUANTITY` with no state mutation.

## F-02 — High — Downgraded finished goods price differently by outlet

**Evidence (source-verified).** `processValueAddedBatch` propagates a downgraded raw grade onto the finished lot (`sourceGradeFactor < 1` branch at `src/farmbench/engine/value-added-processing.ts:1128-1135`) and the batch records `sourceGrade`. `sell_product` -> `sellFinishedGoodLot` only applies a grade haircut to flower goods; canning is priced at the flat register price (`src/farmbench/tools/registry/markets.ts:185-230`). `sell_direct` computes `directSaleEffectiveGrade` -> `finishedGoodSaleGrade`, which returns the non-flower lot grade, and then passes it to `settledLotPriceCents`, where `qualityAdjustedPriceCents` applies the grade haircut (`src/farmbench/tools/registry/market-channels.ts:149-189, 1279-1323`). A B-grade canned lot therefore realises `1,200 × 0.9 = 1,080¢/kg` through `sell_direct` but `1,200¢/kg` through `sell_product`, making the outlet route economically arbitrary.

**Fix.** Create one finished-good base-price authority, e.g. `finishedGoodPriceCentsPerKg(productId, grade)` in `src/farmbench/engine/value-added-processing.ts`, and call it from both `sellFinishedGoodLot` and the direct-sale price path. Alternatively make the register price flat for all non-flower finished goods in both outlets and expose grade only as book-value provenance. Whichever rule is chosen, both outlets must call the same helper.

**Regression.** Positive: create a downgraded (`grade: 'B'`) canning lot and assert `sell_direct` and `sell_product` quote the same base cents/kg for the same lot. Negative: pass caller `priceCentsPerKg`/`grade` to both outlets and assert the engine quote is unchanged and the keys appear in `ignoredArgs`.

## F-03 — Medium — No idempotency key for `process_value_added_batch`

**Evidence (source-verified).** The handler and engine (`src/farmbench/tools/registry/value-added-processing.ts:116-190`, `src/farmbench/engine/value-added-processing.ts:945-1245`) derive the batch amount only from remaining daily capacity. There is no caller request key and no persisted duplicate guard. A retry after a partial-capacity first call consumes the next chunk of the same raw lot, mints a second `VAL-BATCH-…`/`VAL-LOT-…`, and posts a second labour/energy charge. Batch ids remain unique (`nextSequenceAfter`), so this is not a corruption or money mint, but it is a non-idempotent mutation that can spend cash on retry.

**Fix.** Accept an optional `requestKey` on `process_value_added_batch`, persist it on `ProcessingBatchState`, and return the existing batch when the same key is replayed. Also consider a caller-visible explicit input quantity capped by remaining capacity so a retry can be compared.

**Regression.** Positive: call twice with the same request key and assert one batch, one output pair, and one ledger cost. Negative: two different keys against enough raw stock and capacity create two distinct batches and consume exactly the sum of both amounts.

## F-04 — Medium — `sell_product` has no lot selector and silently ignores `lotId`

**Evidence (source-verified).** `sell_product` routes processed products to `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:1387-1398`). `sellFinishedGoodLot` filters all saleable lots for the product and chooses the first lot that covers the quantity (`markets.ts:195-210`); it never reads `lotId`. The generated schema still accepts `lot_id`/`lotId`, and the handler's `ignoredArgs` filter does not include it (`markets.ts:1400-1425`). With several canning batches an agent cannot target the oldest or soonest-expiring lot, and a supplied id is silently discarded.

**Fix.** Resolve an optional `lotId` in `sellFinishedGoodLot`, return `NO_SUCH_LOT` when named and absent (matching `sell_direct`), or explicitly echo `lotId` in `ignoredArgs` and document FIFO/default selection.

**Regression.** Positive: two canning lots, supply `lotId` for the older one, assert that exact lot is reduced/sold and returned as `lotId`. Negative: supply an unknown `lotId` and expect `NO_SUCH_LOT` with no state change.

## F-05 — Medium — Expired finished-good recovery hints are wrong or missing

**Evidence (source-verified).**
- `sell_direct` maps a finished-good `EXPIRED_PRODUCT` block to `enablingTool: 'get_food_safety_status'` (`src/farmbench/tools/registry/market-channels.ts:915-930`); the tool that clears the state is `dispose_expired_finished_good`.
- `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:1006-1020`) and the Night settlement guard (`src/farmbench/engine/market-system.ts:1793-1802`) map every finished-good block, including expiration, to `process_value_added_batch`, which cannot process an expired lot.
- `sell_product` returns `EXPIRED_PRODUCT` with only `{ product, quantity }` (`markets.ts:1394-1398`), no enabling tool.
This contradicts the audit requirement that rejection paths disclose the next enabling tool.

**Fix.** Add one shared helper, e.g. `finishedGoodSaleEnablingTool(block)`, returning `dispose_expired_finished_good` for `EXPIRED_PRODUCT`, `get_food_safety_status` for `WITHDRAWAL_ACTIVE` and `record_chain_audit` for `TRACEABILITY_INCOMPLETE`, and use it in `sell_product`, `sell_direct`, specialty settlement and the Night guard.

**Regression.** Positive: force a canning batch past expiry, call each outlet, assert the rejection code is `EXPIRED_PRODUCT` and `enablingTool` is `dispose_expired_finished_good`. Negative: a live batch still clears the gate and the hint is not emitted.

## F-06 — Medium — Crop-derived batches can inherit an unrelated herd withdrawal

**Evidence (source-verified).** `sourceWithdrawalUntilTick` (`src/farmbench/engine/value-added-processing.ts:640-668`) loops over all `state.livestock` whenever the lot has no `sourceHerdId`; the condition `rawInputProductId(productId) !== undefined` is true for every crop input (`potato`, `pumpkin`, `sugar_beet`), so a crop lot inherits the longest treatment withdrawal from every herd on the farm. The batch stores that tick (`value-added-processing.ts:1168-1174`) and `finishedGoodSaleGate` blocks at sale once `sourceWithdrawalUntilTick > clock.ticks` (`value-added-processing.ts:711-719`). This is inconsistent with the direct probe `matchingWithdrawalActive`, which returns no herds for a crop lot with empty lineage (`src/farmbench/engine/food-safety.ts:74-88`).

**Fix.** When `sourceHerdIds` is empty, return `undefined` for crop products (or restrict to herds whose species matches the source product). Only a lot with explicit source-herd lineage should carry a withdrawal.

**Regression.** Positive: a clean potato lot on a farm with a treated cow can be canned and the finished lot sells without `WITHDRAWAL_ACTIVE`. Negative: a milk lot with `sourceHerdId` of a treated herd still blocks the finished batch.

## F-07 — Low — Healthy canning state lacks an explicit next-enabling-tool hint

**Evidence (source-verified).** `valueAddedObservation` (`src/farmbench/engine/observe-alerts.ts:2619-2802`) publishes line capacity, used/remaining kg, batches, age, days to expiry and finished-lot register price, but no `nextEnablingTool`. `get_value_added_status` only adds `enablingTool` for flower or spoiled lots (`src/farmbench/tools/registry/value-added-processing.ts:255-300`). Profit opportunities list `build_processing_line`/`process_value_added_batch` (`src/farmbench/engine/profit-opportunities.ts:33-45`), but the bounded eight-item observation slice can hide them, and the value-added view itself does not say what to do next.

**Fix.** In `valueAddedObservation` and `get_value_added_status`, add `nextEnablingTool: 'process_value_added_batch'` when an owned line has remaining capacity and a compatible raw lot exists, and `'sell_direct'` when finished lots are unspoiled.

**Regression.** Positive: line plus raw potato lot produces a `process_value_added_batch` hint; finished lot produces `sell_direct`. Negative: no line/raw lot yields no hint.

## F-08 — Low — Sold batches remain visible until the next Night

**Evidence (source-verified).** `get_value_added_status` iterates `valueAdded.batches` unfiltered (`src/farmbench/tools/registry/value-added-processing.ts:211-250`) and `valueAddedAlerts` likewise iterates all batches (`src/farmbench/engine/observe-alerts.ts:2552-2570`). `advanceProcessingNight` prunes inactive batches, but only at Night (`value-added-processing.ts:1305-1310`). After a same-day sale, the sold batch can still appear as in-flight or pending-expiry in status/alerts.

**Fix.** Export `activeProcessingBatches` (currently private at `value-added-processing.ts:767`) and filter status and alert reads by live output lot, or prune the batch at the sale path.

**Regression.** Positive: sell a finished lot, immediately call `get_value_added_status`/observation, assert the batch is gone or marked sold. Negative: an unsold batch is still reported.

## F-09 — Low — Provider schema advertises ignored `quantity`; required args are not enforced

**Evidence (source-verified).** `process_value_added_batch`'s description contains the word `quantity`, so `mutationToolArgKeys` retains `quantity` in the generated schema (`src/farmbench/tools/registry.ts:400-431`), but the handler never reads it and does not include it in `ignoredArgs` (`src/farmbench/tools/registry/value-added-processing.ts:145-190`). Neither `process_value_added_batch` nor `build_processing_line` appears in `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:505-628`), so an empty call reaches the domain handler and returns `UNKNOWN_ID`/`UNKNOWN_PRODUCT` instead of a named `VALIDATION_ERROR`.

**Fix.** Remove `quantity` from the generated process schema (or read and cap it), echo it in `ignoredArgs` if accepted, and add required alternatives for `process_value_added_batch` (`lineId`/`line_id`, `lotId`/`lot_id`) and `build_processing_line` (`kind`/`lineKind`).

**Regression.** Positive: empty calls fail at the boundary with `VALIDATION_ERROR` naming the missing path; passing `quantity` is either honoured or echoed. Negative: valid calls still succeed unchanged.

## Non-finding observations

- **365-day shelf life vs a 365-day season.** A batch minted on day 1 of year 0 expires at ordinal 366 (year 1, day 1), so a normal canning batch cannot spoil inside the first 365-day run unless held in a structure at or above 21 °C (the `finishedShelfLifeMultiplier` gives 0.75 × 365 ≈ 274 days) or carried into a second year. The shelf-life code is correct; the one-season loop simply does not exercise spoilage for an ambient lot.
- **Resolved drift from prior notes.** `PROCESSING_LINES` and `POSTHARVEST_LINES` load all profiles, `ALREADY_INSTALLED` precedes posting, `MAX_PROCESSING_LINES` == 6 is enforced in build and invariant code, spoilage writes a cash-neutral ledger entry, and `postharvestProduceGrade`/`harvestGradeForCrop` are state-derived. These are confirmed in current source and are not open findings.

## Implementation status

Re-verified on 2027-01-02 against the current source tree. Every finding is implemented and exercised end-to-end by `tests/unit/entity-readiness/processing-canning-line.test.ts` (10 passing tests).

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`RAW_UNIT_KG` gains `t: 1000`, `tonne: 1000`, `short_ton: 907.18474`; `processValueAddedBatch` accepts an optional `requestedKg` cap and passes `{ allowFractional: true }` to `consumeInventoryQuantity`); `src/farmbench/engine/storage-logistics.ts` (`consumeInventoryQuantity` optional `allowFractional`); `src/farmbench/engine/state/invariants.ts` (`assertNonNegative` allows fractional continuous-mass lot quantities) | `processing-canning-line.test.ts` → "F-01 tonne sugar beet is processable and unsupported units fail closed" (tonne lot processes to 216 kg `processed_canning`; `bu` unit returns `INVALID_QUANTITY` with no state mutation) |
| F-02 | High | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (finished lot carries the line profile grade and stamps the source quality factor as `netPriceMultiplier`; both outlets read the same `finishedGoodPriceCentsPerKg` register); `src/farmbench/tools/registry/markets.ts` (`sellFinishedGoodLot` grade-blind for non-flower finished goods); `src/farmbench/tools/registry/market-channels.ts` (`directSaleEffectiveGrade`/base register) | `processing-canning-line.test.ts` → "F-02 downgraded raw stock prices identically through sell_direct and sell_product" (finished lot grade `preserved`; direct base 1,200 = register; product quote = base × quality factor; no grade haircut divergence) |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`ProcessingBatchState.idempotencyKey`, replay branch returning `idempotentReplay`, batch records the key); `src/farmbench/tools/registry/value-added-processing.ts` (forwards `idempotencyKey`/`requestId`/`requestKey`); provider schema exposes `idempotencyKey` | `processing-canning-line.test.ts` → "F-03 the handler honours an idempotency key and rejects a replay from re-charging" (same key returns the same batch, one ledger posting, unchanged cash; second key mints a distinct batch) |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets.ts` (`sellFinishedGoodLot` accepts `requestedLotId`, returns `NO_SUCH_LOT`, FIFO by produced ordinal when absent; handler reads `lotId`/`lot_id`) | `processing-canning-line.test.ts` → "F-04 sell_product targets the requested lot and refuses an unknown lot" |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`finishedGoodSaleRefusal` block → enabling-tool table); used by `sell_product` (`markets.ts`), `sell_direct` (`market-channels.ts`), specialty settlement (`markets-specialty.ts`) and the Night settlement guard (`market-system.ts`) | `processing-canning-line.test.ts` → "F-05 expired canning lots refuse with dispose_expired_finished_good at both outlets" |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`sourceWithdrawalUntilTick` resolves species via `livestockProductSpeciesIds`, which is empty for crops) | `processing-canning-line.test.ts` → "F-06 a clean crop batch does not inherit an unrelated herd withdrawal" (potato batch carries no inherited withdrawal tick; a treated-herd milk lot still returns `WITHDRAWAL_BLOCKED`) |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/value-added-processing.ts` (`enablingTool: 'process_value_added_batch'` on lines with capacity and raw stock, `enablingTool: 'sell_product'`/`'dispose_expired_finished_good'` on finished lots); `src/farmbench/engine/observe-alerts.ts` (`valueAddedObservation` line `enablingTool`) | `processing-canning-line.test.ts` → "F-07 healthy lines and finished lots publish the next enabling tool" |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`activeProcessingBatches` exported); `src/farmbench/tools/registry/value-added-processing.ts` (status filters to live batches); `src/farmbench/engine/observe-alerts.ts` (`valueAddedAlerts` and `valueAddedObservation` filter to live batches) | `processing-canning-line.test.ts` → "F-08 a sold batch drops out of status and observation immediately" |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS` adds `build_processing_line: kind` and `process_value_added_batch: lineId + lotId`); `src/farmbench/tools/registry/value-added-processing.ts` (optional `quantity`/`quantityKg` honoured as an input-kg cap instead of being silently ignored; description reworded) | `processing-canning-line.test.ts` → "F-09 empty calls fail at the boundary and an explicit quantity caps the batch" |

### Intentional behaviour changes

- Continuous-mass inventory lots may now hold fractional quantities (`kg`, `lb`, `cwt`, `t`, `tonne`, `short_ton`); discrete units, bushels and litres stay integral. This is required for a 240 kg/day canning line to consume a slice of a tonne-denominated sugar-beet lot. `consumeInventoryQuantity` keeps its integer settlement guard unless a caller (processing) opts in with `allowFractional`.
- `process_value_added_batch` now honours an optional caller `quantity` as an input-kilogram upper bound (capped by source stock and remaining daily capacity), so the advertised schema key is live rather than ignored.
- `lat.md/invariants.md` and `lat.md/core-primitives.md` were updated to match the continuous-mass exemption.
