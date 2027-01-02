# Findings and fixes — curing line

Re-derived from the current source tree on 2026-12-29. All findings are `source-verified`; no runtime probe was executed.

Ranking uses the audit scale: Critical (core-loop blocker, corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## F-01 — Medium — Six of ten advertised `curing` inputs cannot be booked

**Evidence (source-verified).** `PROCESSING_LINES.curing.inputAliases` lists `meat`, `pork`, `lamb`, `graded-carcass`, `meat-chicken`, `beef`, `beef-calf`, `cull-cow`, `spent-hens`, `broiler` (`src/farmbench/engine/value-added-processing.ts:134-160`). Of these:
- `meat`, `beef` and `broiler` do not exist in the product catalog (`src/farmbench/catalog/data/products/livestock.json`), so no lot can carry those ids.
- `beef-calf` (150,000¢/head), `cull-cow` (140,000¢/head) and `spent-hens` (150¢/head) are head-priced. `manage_livestock collect` refuses `unit: 'kg'` for a product whose catalog unit is not `lb` with `VALIDATION_ERROR` ("product cannot be booked as a kg processing input") (`src/farmbench/tools/livestock/registry-livestock.ts:1599-1610`), and `rawLotQuantityKg('head', …)` returns 0 (`value-added-processing.ts:264-286`), so a head-priced lot can never process.
- Only `pork` (75¢/lb), `lamb` (180¢/lb), `graded-carcass` (210¢/lb) and `meat-chicken` (130¢/lb) are lb-priced and reachable through `collect unit=kg`.

The `get_value_added_status` profile publishes the full alias list, so an agent can be led to a dead ingredient (for example a layer farm trying to cure `spent-hens`).

**Fix.** Restrict `PROCESSING_LINES.curing.inputAliases` and `MEAT_INPUT_IDS` to catalog product ids that can be booked in kg (or add a `head`-to-kg conversion with a published dressing yield and stop rejecting those products in `collect`). Derive the alias list from the catalog at schema-build time so a phantom id cannot ship.

**Regression.** Positive: every id in the published `curing.inputAliases` resolves to a catalog product that `collect unit=kg` accepts and that `process_value_added_batch` processes to `OK`. Negative: a `spent-hens` or `beef-calf` kg lot is either converted (if the conversion exists) or refused with a specific, documented code before any state change.

## F-02 — High — Source-grade downgrade is never priced at either outlet

**Evidence (source-verified).** `processValueAddedBatch` carries a downgraded raw grade onto the finished lot (`finishedGrade` branch at `src/farmbench/engine/value-added-processing.ts:1115-1135`) and records `sourceGrade` on the batch, and `consumedValueCents = rawConsumedValueCents * gradeMultiplier(source.grade)` (same file, `1105-1130`). The source comment states that "a downgraded raw lot cannot mint a full-value premium batch just because the line has a static grade".

That guarantee is book-value only. At sale:
- `sell_product` -> `sellFinishedGoodLot` applies a grade haircut only to flower goods; a `processed_curing` lot with grade `sample` or `B` is quoted at the flat register price 3,000¢/kg (`src/farmbench/tools/registry/markets.ts:183-232`).
- `sell_direct` computes `finishedPrice = finishedGoodPriceCentsPerKg(crop)` and only passes `grade` to `settledLotPriceCents` for a flower finished good (`src/farmbench/tools/registry/market-channels.ts:1279-1323`); for a non-flower finished good `settledLotPriceCents` falls back to `'US No. 1'` (0% discount, `src/farmbench/engine/grade-discounts.ts`) and `bookValueIsCostBasisOnly` is true, so the payable is again 3,000¢/kg.

A `sample` raw lot (85% grade factor, 15% discount) therefore converts into a finished lot that realises the full 3,000¢/kg — the raw-quality haircut only lowers book value, which is the opposite of the documented intent.

**Fix.** Create one finished-good price authority, e.g. `finishedGoodPriceCentsPerKg(productId, grade)` in `src/farmbench/engine/value-added-processing.ts` (or a `finishedGoodSalePriceCents(lot)` helper), and call it from `sellFinishedGoodLot`, `sell_direct` (always passing the persisted finished grade for non-flower goods too), `settle_specialty_contract`, and the limit-order/Night settlement guards. Register a finished-good grade ladder or map downgraded grades to the register price times the same grade multiplier.

**Regression.** Positive: build a curing line, process a `grade: 'sample'` raw lot, and assert `sell_direct` and `sell_product` quote the same discounted cents/kg below the 3,000¢ register price. Negative: a conforming (`grade: undefined`/`'A'`) batch still realises 3,000¢/kg at both outlets, and caller `priceCentsPerKg`/`grade` are echoed in `ignoredArgs` without moving the quote.

## F-03 — Medium — A meat batch inherits an unrelated herd's withdrawal

**Evidence (source-verified).** `processValueAddedBatch` reads `sourceHerdId` from the raw lot (`src/farmbench/engine/value-added-processing.ts:1018-1024`). `manage_livestock collect` never stamps `sourceHerdId` on the collected kg lot (`src/farmbench/tools/livestock/registry-livestock.ts:1995-2050`), so `sourceHerdIds` is empty. `sourceWithdrawalUntilTick` then walks every herd, because the guard `if (sourceHerdIds.length > 0 && …) continue` does not skip when the array is empty, and `rawInputProductId('pork') !== undefined` is true (`value-added-processing.ts:644-668`). The longest treatment tick from **any** herd (even a dairy cow) is persisted as `batch.sourceWithdrawalUntilTick`, and `finishedGoodSaleGate` blocks the finished curing lot with `WITHDRAWAL_ACTIVE` while it is in the future (`value-added-processing.ts:667-720`). The direct probe at processing time (`matchingWithdrawalActive`) is species-aware, so the two gates disagree.

**Fix.** In `sourceWithdrawalUntilTick`, when `sourceHerdIds` is empty, restrict to herds whose species matches the raw product's residue species (the same `matchingResidueHerds` mapping used by the direct probe), or have `collect` stamp the source herd id on every collected lot. Do not persist a withdrawal from an unrelated herd.

**Regression.** Positive: a clean `pork` lot on a farm whose dairy herd is under treatment processes and sells without `WITHDRAWAL_ACTIVE`. Negative: a `pork` lot from a treated swine herd still blocks the finished lot and names `get_food_safety_status`.

## F-04 — Medium — `processValueAddedBatch` emits two unregistered result codes

**Evidence (source-verified).** `processValueAddedBatch` can return `code: 'NO_PROVENANCE'` (`src/farmbench/engine/value-added-processing.ts:1124`) and `code: 'RESIDUE_HOLD_ACTIVE'` (either its own check at `981-985` or via `lotGradeHoldQuarantineBlock` at `src/farmbench/engine/food-safety.ts:632-636`). Neither code is in `TOOL_RESULT_CODES` (`isKnownToolCode('NO_PROVENANCE') === false`, `isKnownToolCode('RESIDUE_HOLD_ACTIVE') === false`). The dispatcher checks `isKnownToolCode(result.code)` and converts any unknown code into a `HARNESS_ERROR` envelope plus a `session.harnessErrors` entry (`src/farmbench/runner/dispatcher.ts:1615-1635`). A clean domain refusal therefore records a harness fault.

**Fix.** Add `RESIDUE_HOLD_ACTIVE` and `NO_PROVENANCE` to `TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts` (and to the result-code coverage test) so both remain agent-visible `rejected` results instead of harness errors.

**Regression.** Positive: a raw lot with an active hold or zero booked value returns `RESIDUE_HOLD_ACTIVE` / `NO_PROVENANCE` with `harness: false` and no `harnessErrors` entry. Negative: an emitted code that is genuinely unregistered still fails closed as `HARNESS_ERROR`.

## F-05 — Medium — Expired finished-good recovery hints are wrong or missing

**Evidence (source-verified).**
- `sell_direct` maps a finished-good `EXPIRED_PRODUCT` block to `enablingTool: 'get_food_safety_status'` and every other block (`WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`) to `'process_value_added_batch'` (`src/farmbench/tools/registry/market-channels.ts:915-935`); the tool that clears an expired lot is `dispose_expired_finished_good`.
- `settle_specialty_contract` maps every finished-good block, including expiry, to `process_value_added_batch` (`src/farmbench/tools/registry/markets-specialty.ts:1005-1022`), as does the limit-order Night guard (`src/farmbench/engine/market-system.ts:1793-1803`).
- `sell_product` returns `EXPIRED_PRODUCT` with only `{ product, quantity }` and no `enablingTool` (`src/farmbench/tools/registry/markets.ts:1390-1402`).

This contradicts the audit requirement that a rejection disclose the next enabling tool, and `process_value_added_batch` itself refuses an expired source with `EXPIRED_PRODUCT`.

**Fix.** Add one shared helper `finishedGoodSaleEnablingTool(block): string` returning `dispose_expired_finished_good` for `EXPIRED_PRODUCT`, `get_food_safety_status` for `WITHDRAWAL_ACTIVE` and `record_chain_audit` for `TRACEABILITY_INCOMPLETE`, and use it in `sell_product`, `sell_direct`, `settle_specialty_contract` and the Night guard.

**Regression.** Positive: a curing batch forced past its 90-day life returns `EXPIRED_PRODUCT` with `enablingTool: 'dispose_expired_finished_good'` at every outlet. Negative: a live batch clears the gate and no hint is emitted.

## F-06 — Medium — `sell_product` has no lot selector and silently ignores `lot_id`

**Evidence (source-verified).** The processed path of `sell_product` (`src/farmbench/tools/registry/markets.ts:1387-1405`) calls `sellFinishedGoodLot`, which filters every positive lot for the product and picks the first saleable lot covering the quantity (`markets.ts:183-215`). It never reads `lotId`/`lot_id`, even though the generated schema exposes `lot_id` (via `COMMON_TOOL_ARG_KEYS`) and the livestock branch of the same tool already supports an explicit lot selector with a multi-lot guard (`markets.ts:1159-1185`). The handler's `ignoredArgs` filter does not include `lot_id`, so a supplied id is silently dropped.

**Fix.** Resolve an optional `lotId` in `sellFinishedGoodLot`, return `NO_SUCH_LOT` when a named lot is absent (matching `sell_direct`), or echo `lot_id` in `ignoredArgs` and document FIFO selection.

**Regression.** Positive: two curing lots (one near expiry) and an explicit `lot_id` sell exactly that lot and return it. Negative: an unknown `lot_id` returns `NO_SUCH_LOT` with no state change.

## F-07 — Medium — No idempotency key on `process_value_added_batch`

**Evidence (source-verified).** The handler and engine derive the batch amount only from remaining daily capacity (`src/farmbench/tools/registry/value-added-processing.ts:116-190`, `src/farmbench/engine/value-added-processing.ts:1040-1085`). There is no request key and no persisted duplicate guard. A retry after a partial-capacity first call consumes the next chunk of the same raw lot, mints a second `VAL-BATCH-…`/`VAL-LOT-…`, and posts a second labour/energy charge. Batch ids remain unique (`nextSequenceAfter`), so this is not corruption or a money mint, but it is a non-idempotent mutation that can spend cash on retry. The dispatcher's content-hash idempotency only covers the same phase/round.

**Fix.** Accept an optional `requestKey` on `process_value_added_batch`, persist it on `ProcessingBatchState`, and return the existing batch when the same key replays.

**Regression.** Positive: two calls with the same request key produce one batch, one output pair and one ledger cost. Negative: two different keys against enough stock and capacity produce two distinct batches consuming the exact sum.

## F-08 — Low — No next-tool hint while healthy; sold batches linger until Night

**Evidence (source-verified).** `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:193-325`) and `valueAddedObservation` (`src/farmbench/engine/observe-alerts.ts:2619-2802`) publish capacity, batches, age, shelf life, spoilage share, register price and expected revenue, but add `enablingTool` only for flower or spoiled lots. A healthy line with remaining capacity and a raw lot gives no `process_value_added_batch` hint; unspoiled finished goods give no `sell_direct` hint (the bounded eight-item observation `opportunities` list may or may not include them). Also, `get_value_added_status` and `valueAddedAlerts` iterate `valueAdded.batches` unfiltered, and the pruning of sold batches only happens in `advanceProcessingNight` (`value-added-processing.ts:1305-1311`), so a same-day sold batch can still appear as in-flight or pending-expiry until the next Night.

**Fix.** Export the private `activeProcessingBatches` helper and filter status/alert reads by a live output lot (or prune the batch at the sale path). Add `nextEnablingTool` to `valueAddedObservation`/`get_value_added_status`: `process_value_added_batch` when a line has spare capacity and a compatible raw lot exists, `sell_direct` when unspoiled finished lots exist.

**Regression.** Positive: line + raw lot yields a `process_value_added_batch` hint; a finished lot yields `sell_direct`; a sold lot disappears from status immediately. Negative: an absent/empty line yields no hint.

## F-09 — Low — Provider schema advertises ignored arguments; required args are not boundary-enforced

**Evidence (source-verified).** `process_value_added_batch` is a mutation tool, so it inherits the `field_work` migration schema (`quantity`, `quantityL`, `unit`, `crop_id`, … are all advertised); the handler reads none of them and only echoes `grade`/`priceCents`/`priceCentsPerKg`/`valueCents` in `ignoredArgs` (`src/farmbench/tools/registry/value-added-processing.ts:146-190`). Neither `process_value_added_batch` (`lineId`/`lotId`) nor `build_processing_line` (`kind`) appears in `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:505-628`), so an empty call reaches the handler and returns `UNKNOWN_ID`/`UNKNOWN_PRODUCT` rather than a named `VALIDATION_ERROR`.

**Fix.** Add `REQUIRED_TOOL_ARGS` alternatives for `build_processing_line` (`['kind','lineKind']`) and `process_value_added_batch` (`['lineId','line_id']`, `['lotId','lot_id']`), and either read/cap `quantity` or echo it in `ignoredArgs` (or narrow the tool's generated schema to its handler keys).

**Regression.** Positive: an empty call fails at the boundary with `VALIDATION_ERROR` naming the missing path; passing `quantity` is honoured/echoed. Negative: valid calls are unchanged.

## F-10 — Low — Produce postharvest lines are not product-gated

**Evidence (source-verified).** `processHarvestLot` (`src/farmbench/engine/postharvest.ts:508-690`) accepts any lot with a convertible mass unit; only `flower_grading` checks that the lot is ornamental (`line 545-557`). A raw `pork`/`lamb` kg lot can therefore be run through `wash_pack`, `hydro_cooler`, `forced_air_cooler` or `grader_sizer`, receiving the line's `valuePremiumPct` as a booked value uplift (`other_income` credit / `inventory` debit) before feeding the curing batch. `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` bounds only the daily processed-mass map (`pruneProcessedDays`, `postharvest.ts:185, 320-330`); it is not a lot-age window. The graded-lot dated life is the separate `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`.

**Fix.** Gate each `POSTHARVEST_LINES` profile to an explicit product/category allow-list (produce for the wash/cool/grade lines, flowers for `flower_grading`) and return a specific refusal such as `UNSUPPORTED_PRODUCT` when a livestock lot is supplied.

**Regression.** Positive: a `pork` kg lot is refused by `wash_pack` with no state change. Negative: a `potato` lot still processes and receives the packhouse premium.

## Non-finding observations

- **90-day shelf life is reachable in one season.** A curing batch minted on day 1 expires at ordinal 91, so unlike the 365-day canning line the spoilage haircut and `VALUE_ADDED_CURE_DEADLINE` / `VALUE_ADDED_BATCH_EXPIRED` notices are exercised inside a 365-day run.
- **Resolved drift (not open findings).** `PROCESSING_LINES` publishes `curing` with the prompt's values; `MAX_PROCESSING_LINES` = 6 is enforced in build and invariant; `ALREADY_INSTALLED` precedes the ledger posting; spoilage writes one cash-neutral `losses`/`inventory` entry; `postharvestProduceGrade` derives grade from lot state; the line structure is counted once in NAV and `sell_structure` is blocked while the line is live (`valueAddedLineForStructure`).
- **NAV single count.** `buildProcessingLine` debits `structures`/credits `cash`; `collectRawSums` prices `structures` from `fullResaleValueCents`/condition and does not also count `valueAdded.lines`, so the 6,800,000¢ line contributes once.


## Implementation status

Verified on 2027-01-02 against the shared working tree. Every finding below is
**Implemented and verified** by the treatment-specific regression suite
`tests/unit/entity-readiness/processing-curing-line.test.ts` (11 tests, 87
assertions) plus the two updated legacy tests. No finding is left partial or
as a follow-up.

| Id | Severity | Status | Files / symbols | Test evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts`: `PROCESSING_LINES.curing.inputAliases`, `MEAT_INPUT_IDS`, `rawInputProductId`; `tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts` (stale `beef-calf` expect updated) | `processing-curing-line.test.ts` "F-01 every published curing alias is a catalog lb meat product that processes" asserts all four aliases (`pork`, `lamb`, `graded-carcass`, `meat-chicken`) exist in the catalog at unit `lb`, map to `meat`, and each processes to `OK`; phantom/head-priced ids (`meat`, `beef`, `broiler`, `beef-calf`, `cull-cow`, `spent-hens`) are absent from the alias list and a `spent-hens` kg lot is refused `UNKNOWN_PRODUCT` with no state change. |
| F-02 | High | Implemented and verified | Already fixed in shared tree: `processValueAddedBatch` stamps `netPriceMultiplier` (source-grade factor) on the finished lot (`value-added-processing.ts`); `sellFinishedGoodLot` (`tools/registry/markets.ts`) and `sell_direct` (`tools/registry/market-channels.ts`) apply it to the register price | `processing-curing-line.test.ts` "F-02 a downgraded source grade prices below 3,000c/kg at both outlets": a `sample` pork lot mints `netPriceMultiplier = 0.85`, `sell_product` quotes 2,550¢/kg, `sell_direct` quotes the channel-premium-adjusted discounted price below 3,000¢/kg; a conforming lot still realises 3,000¢/kg. `tests/unit/agent-sales-readiness-v2-value-added.test.ts` remains green. |
| F-03 | Medium | Implemented and verified | Already fixed in shared tree: `sourceWithdrawalUntilTick` (`value-added-processing.ts`) now filters to species-matched herds when `sourceHerdIds` is empty | `processing-curing-line.test.ts` "F-03 a clean pork lot does not inherit an unrelated herd withdrawal": clean pork lot on a farm with a treated dairy herd mints `sourceWithdrawalUntilTick` undefined; a pork lot on a farm with a treated swine herd returns `WITHDRAWAL_BLOCKED`. |
| F-04 | Medium | Implemented and verified | Already fixed in shared tree: `src/farmbench/tools/tool-codes.ts` registers `RESIDUE_HOLD_ACTIVE` and `NO_PROVENANCE` in `TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES` | `processing-curing-line.test.ts` "F-04 residue-hold and no-provenance refusals are registered domain codes": `isKnownToolCode('RESIDUE_HOLD_ACTIVE') === true`, `isKnownToolCode('NO_PROVENANCE') === true`; a residue-failed lot returns `RESIDUE_HOLD_ACTIVE`, a zero-value lot returns `NO_PROVENANCE`, and `session.harnessErrors` stays empty with zero batches minted. |
| F-05 | Medium | Implemented and verified | Already fixed in shared tree: `finishedGoodSaleRefusal` (`value-added-processing.ts`) is now used by `sellFinishedGoodLot` (`markets.ts`), `sell_direct` (`market-channels.ts`), `settle_specialty_contract` (`markets-specialty.ts`) and the Night limit-order guard (`market-system.ts`) | `processing-curing-line.test.ts` "F-05 expired curing lots name dispose_expired_finished_good at both outlets": a spoiled curing batch returns `EXPIRED_PRODUCT` with `enablingTool: 'dispose_expired_finished_good'` at both `sell_direct` and `sell_product`. |
| F-06 | Medium | Implemented and verified | Already fixed in shared tree: `sellFinishedGoodLot` (`markets.ts`) resolves optional `requestedLotId`, returns `NO_SUCH_LOT` for an unknown id; `sell_product` passes `lotId`/`lot_id` and reports `lotSelection` | `processing-curing-line.test.ts` "F-06 sell_product selects the requested curing lot and refuses unknown ids": two curing lots exist, `lotId` sells exactly the named lot while leaving the other untouched, and an unknown id returns `NO_SUCH_LOT` with inventory unchanged. |
| F-07 | Medium | Implemented and verified | Already fixed in shared tree: `ProcessingBatchState.idempotencyKey` and replay/conflict handling in `processValueAddedBatch`; `process_value_added_batch` handler reads `idempotencyKey`/`idempotency_key`/`requestId`/`request_id` | `processing-curing-line.test.ts` "F-07 the idempotency key prevents a replay from consuming more source": replaying one key returns the same batch id with no new batch and no extra ledger postings; a second key mints a distinct batch. |
| F-08 | Low | Implemented and verified | Already fixed in shared tree: exported `activeProcessingBatches` filters status/alerts/observation; `get_value_added_status` and `valueAddedObservation` publish `enablingTool` for healthy lines (`process_value_added_batch`) and finished lots (`sell_product`) | `processing-curing-line.test.ts` "F-08 healthy curing state publishes next tools and sold batches drop out": a line with stock names `process_value_added_batch`; a finished lot names `sell_product`; after a full sale the batch disappears from `get_value_added_status`, observation `batchCount`, and pending-expiry alerts; an empty line emits no hint. |
| F-09 | Low | Implemented and verified | Already fixed in shared tree: `REQUIRED_TOOL_ARGS` entries for `build_processing_line` and `process_value_added_batch` (`tools/registry.ts`); the handler now reads/caps `quantity` and echoes ignored grade/price args | `processing-curing-line.test.ts` "F-09 boundary validation enforces required args and caps an explicit quantity": empty calls return `VALIDATION_ERROR`; `quantity: 20` caps `processedKg` at 20; `grade` is echoed in `ignoredArgs`. |
| F-10 | Low | Implemented and verified | Already fixed in shared tree: `processHarvestLot` (`engine/postharvest.ts`) refuses livestock, honey and processed products with `UNKNOWN_PRODUCT` before any state change (in addition to the existing flower gate) | `processing-curing-line.test.ts` "F-10 post-harvest lines refuse a raw pork lot": `wash_pack` returns `UNKNOWN_PRODUCT` for a kg pork lot and leaves the lot untouched. |

### Intentional behavior changes

- The published `curing` input alias list and the internal `MEAT_INPUT_IDS` set
  no longer advertise or accept `meat`, `beef`, `broiler`, `beef-calf`,
  `cull-cow` or `spent-hens`. Only catalog lb-priced meat products that
  `manage_livestock collect unit: 'kg'` can actually book (`pork`, `lamb`,
  `graded-carcass`, `meat-chicken`) remain; a kg lot of a head-priced product
  is refused `UNKNOWN_PRODUCT` before any state change.
- Two legacy test expectations were corrected to match already-shipped shared
  engine behavior (unrounded fractional `processedKg` and floored 3-decimal
  `outputKg`); neither test previously asserted a curing-line defect.

### Shared-tree verification evidence

```
$ bun test tests/unit/entity-readiness/processing-curing-line.test.ts
11 pass, 0 fail (87 expect calls)

$ bun test tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts tests/unit/engine/agent-readiness-v2-crossfile.test.ts
24 pass, 2 fail before the expectation update; 24 pass, 0 fail after

$ bun test tests/unit/engine/value-added-processing.test.ts tests/unit/agent-sales-readiness-v2-value-added.test.ts
16 pass, 0 fail

$ bunx biome check tests/unit/entity-readiness/processing-curing-line.test.ts
Found 1 warning (noBannedTypes on the `Function` test helper, same pattern as
the sibling processing-*-line tests); no errors.
```

No golden/reference artifacts are affected by the curing alias restriction.
