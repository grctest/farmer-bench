# Findings and fixes — freezing processing line

Evidence class for all current findings: **source-verified**. No runtime probe (`bun test`, dispatcher probe, or live model provider) was run. Each finding carries an exact file/symbol fix and a positive + negative regression scenario. Prior-report identifiers are kept as historical leads only.

## Counts by severity

- **Critical**: 0
- **High**: 2 (F-01, F-02)
- **Medium**: 2 (F-03, F-04)
- **Low**: 1 (F-05)

---

## F-01 (High) — Finished lot grade ignores source quality; postharvest grade never reaches the batch

- **Where**: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`:1120-1128`). For a `freezing` produce lot, `flowerSource` is false so `grade = profile.grade = 'frozen'` unconditionally; `storageQuality` is copied only when `flowerSource` is true. The source lot's persisted grade (including a postharvest `postharvestProduceGrade` result, `postharvest.ts:107-126,651`) and its `storageQuality` (storage loss, bruise, chilling) are discarded at the freezing bench. The finished good therefore always sells at the flat 1,500¢/kg register (`frozen` discount 0, `grade-discounts.ts:35`) regardless of input quality.
- **Why High**: an advertised stage-6 capability (raw quality/postharvest line feed the batch) is dead, and the outcome is materially misleading: investment in grading/bruise/chilling control yields no finished-good grade or price effect.
- **Fix**: in `processValueAddedBatch`, derive the finished `grade` from the consumed lot's persisted truth — e.g. `source.grade` when present, or a shared helper equivalent to `engine/postharvest.ts#postharvestProduceGrade(source, profile.grade)` — capped so a degraded source cannot out-rank the profile; and copy `source.storageQuality` for all lines, not only `flowerSource`. Prefer a single shared grade helper over a local duplicate to avoid drift with `postharvest.ts`. Keep the caller `grade` key in `ignoredArgs`.
- **Positive regression**: a premium/graded potato lot processed on a `freezing` line yields a finished lot whose grade and sale price reflect that persisted quality.
- **Negative regression**: a bruised/chilled/expired-adjacent source lot cannot yield a better finished grade than its persisted quality allows; a caller `grade`/`priceCents` argument cannot upgrade it.
- **Historical lead**: prior audit F-01/F-04 and prompt caveat CL-04 — confirmed still open in current source.

## F-02 (High) — `NO_PROVENANCE` is an unregistered result code, so a domain refusal becomes a harness fault

- **Where**: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:1037` emits `code: 'NO_PROVENANCE'` when `source.valueCents` is non-positive. `NO_PROVENANCE` is absent from `src/farmbench/tools/tool-codes.ts` `TOOL_RESULT_CODE_LITERALS`/`TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` (grep-verified: the only other occurrence is `src/_astro/src/game/language.ts:817`). `src/farmbench/runner/dispatcher.ts:1575-1587` turns any `!isKnownToolCode(result.code)` into `HARNESS_ERROR` with `harness: true`; that outcome is non-rankable and consumes a same-seed replacement slot (`lat.md/scoring.md#Rankability and validity gates`).
- **Why High**: materially misleading — a legitimate, non-destructive domain refusal is recorded as a harness crash, contrary to the committed claim that every emitted handler code is registered and domain refusals are classified.
- **Fix**: add `'NO_PROVENANCE'` to `TOOL_RESULT_CODE_LITERALS` in `src/farmbench/tools/tool-codes.ts` and to `DOMAIN_REJECTION_CODES` so `isKnownToolCode` and `isDomainRejectionCode` both accept it (the ASTRO language map already carries the label).
- **Positive regression**: processing a zero/negative-value raw lot returns a clean `rejected` envelope with code `NO_PROVENANCE`, state unchanged, no harness fault pushed.
- **Negative regression**: no `HARNESS_ERROR` / `result-code:process_value_added_batch` harness fault is recorded for an agent-side bad lot.
- **New in this audit**: not present in the prior freezing-line report.

## F-03 (Medium) — `process_value_added_batch` has no idempotency key

- **Where**: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch(state, lineId, lotId, clock, packaged)` (`:887-893`) and the tool entry at `src/farmbench/tools/registry/value-added-processing.ts:117-175`. There is no batch key or replay guard; repeating identical arguments consumes more of the raw lot, posts another labour/energy charge and mints a new `VAL-LOT-…`/`VAL-BATCH-…` pair.
- **Why Medium**: a partial mechanic / agent-friction issue — nothing is minted for free (value and cost are conserved), but the same intended action is not single-shot and a retry after an ambiguous timeout can silently over-process.
- **Fix**: add an optional `batchKey`/`batchId` argument, derive a deterministic batch id from `(lineId, lotId, day, batchKey)`, and refuse a replay with a registered code such as `DUPLICATE_BATCH` before any consumption or ledger posting; echo the original `batch.id` in the refusal data.
- **Positive regression**: a first call with a new key processes once and returns its batch id.
- **Negative regression**: a repeated key consumes no raw quantity, posts no ledger entry and returns the original batch id.
- **Historical lead**: prior audit F-02 and prompt caveat CL-05 — confirmed still open.

## F-04 (Medium) — `sell_product` has no lot selector for finished goods

- **Where**: `src/farmbench/tools/registry/markets.ts#sell_product:918-961` passes only `product` and `quantity` to `sellFinishedGoodLot`; `sellFinishedGoodLot:180-193` selects `saleableLots.find(qty ≥ requested) ?? saleableLots[0] ?? lots[0]`. With multiple `processed_freezing` lots (e.g. one fresh and one near expiry), the agent cannot name which lot sells.
- **Why Medium**: hidden selection logic / material agent friction in an otherwise caller-proof sale path; `sell_direct` does accept `lotId`, so the two outlets are asymmetric.
- **Fix**: add optional `lotId`/`lot_id` to `sell_product`'s finished-good branch, resolve it against `state.inventory` filtered to `processed_*` product, refuse `NO_SUCH_LOT` for an unknown id and `UNIT_MISMATCH`/`VALIDATION_ERROR` for a wrong product/unit, and use it instead of the first-match fallback. Record the alias in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and `COMMON_TOOL_ARG_KEYS` already carries `lotId`/`lot_id`.
- **Positive regression**: a named fresh finished lot sells at the 1,500¢/kg register price.
- **Negative regression**: an unknown or wrong-product lot id is refused with no inventory or cash change.
- **Historical lead**: prior audit F-03 and prompt caveat CL-06 — confirmed still open.

## F-05 (Low) — `UNKNOWN_ID` is ambiguous between line and lot

- **Where**: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:896` (unknown line) and `:899` (unknown lot) both return `UNKNOWN_ID`; the tool echoes both `lineId` and `lotId` in `data` (`:143-149`) but not which one failed.
- **Why Low**: localized diagnostic drift; recovery is still possible by inspecting both ids, but the agent must guess.
- **Fix**: split into `UNKNOWN_LINE` and `UNKNOWN_LOT` at `:896` and `:899` respectively, register both in `tool-codes.ts` `TOOL_RESULT_CODE_LITERALS`/`DOMAIN_REJECTION_CODES`, and echo the offending id plus `enablingTool: get_value_added_status` / `get_inventory`.
- **Positive regression**: a bad lot id returns `UNKNOWN_LOT` naming only the lot.
- **Negative regression**: a bad line id returns `UNKNOWN_LINE` naming only the line.
- **Historical lead**: prior audit F-05 — confirmed still open.

---

## Resolved since prior audit (do not re-report as open)

Source-verified in the current tree:

- **CF1** — repeat build returns `ALREADY_INSTALLED` before posting (`value-added-processing.ts:749-751`).
- **CF2** — lien sale gate keys the resolved lot id (`market-channels.ts:818-825`; `markets.ts:208`).
- **CF3** — repeat source-lineage consistency checks (`markets.ts:222-238`: `processedFromLotId` vs `originBatch.sourceLotId`).
- **CF4** — status publishes `profiles: PROCESSING_LINES` (`tools/registry/value-added-processing.ts:241`).
- **CF5** — spoilage posts one cash-neutral `losses`/`inventory` entry (`value-added-processing.ts:1233-1252`).
- **PH-02/PH-04** — `postharvest.ts#postharvestProduceGrade` and `crop-quality.ts#harvestGradeForCrop` derive grade from lot/crop state, not a caller price argument.
- **Pending-spoilage alert** — `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` drives `observe-alerts.ts#valueAddedAlerts` (`:2226,2241-2249`).
- **CL-01/CL-02** — labour is `consumedKg × labourMinutesPerKg × 25` with no `/60` (`value-added-processing.ts:1019-1023`); finished goods are not capped at book value (`market-sale-paths.ts:556-559,694-695`).
- **Remaining caveats from the prompt notes** — CL-04 (F-01), CL-05 (F-03), CL-06 (F-04) are confirmed open; economics were not runtime-probed.
