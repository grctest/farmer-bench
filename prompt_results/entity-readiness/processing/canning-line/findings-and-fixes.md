# Findings and fixes — canning processing line

Evidence frame: current source, seed `1` / `standard` / default opening / 365-day horizon recorded but **not executed**. Every current claim below is **source-verified**; no runtime probe. Prior-audit items are **historical** and re-verified in the last section.

Severity key (from the prompt): Critical = core-loop blocker, corruption, crash or money mint; High = advertised capability dead, materially misleading, exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Ranked findings

| ID | Severity | Title | Status |
|---|---|---|---|
| F-01 | High | Finished canning lot takes the static `preserved` grade, not persisted source quality | Open (historical CL-04) |
| F-02 | High | Phantom `decommission_processing_line` hint; dead decommission helper blocks line salvage/replacement | Open (new this audit) |
| F-03 | Medium | No batch idempotency key; duplicate processing mints lots and reposts cost | Open (historical CL-05) |
| F-04 | Medium | `sell_product` has no finished-lot selector; a supplied `lotId` is unused | Open (historical CL-06) |
| F-05 | Medium | 365-day shelf-life spoilage is unreachable inside a 365-day horizon | Open (source-impossibility) |
| F-06 | Low | Ambiguous `UNKNOWN_ID`; tool description omits produce/cwt raw-lot sourcing | Open |
| F-07 | Low | Expired finished goods get an inconsistent recovery hint at `sell_direct` | Open |

No Critical finding: the build → process → sell loop is present, caller-proof and non-destructive on its rejection paths.

---

## F-01 (High) — Finished canning lot takes the static `preserved` grade

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, grade assignment at `:1120-1128`; profile grade `PROCESSING_LINES.canning.grade = 'preserved'` at `:91`.
- **Evidence:** for every non-flower source, `grade: profile.grade`; only a `flowerSource` inherits `source.grade` and `source.storageQuality`. A graded post-harvest produce lot does carry `postharvestProduceGrade(lot, profile.grade)` (`src/farmbench/engine/postharvest.ts:649-658`, `:107-126`) and its book value flows into the batch (`value-added-processing.ts:1039-1048`), but the finished label ignores it. Caller `grade` is echoed as ignored (`src/farmbench/tools/registry/value-added-processing.ts:159-172`), so neither caller nor source truth can set it. This is materially misleading provenance/compliance for a preserved food lot.
- **Exact fix:** in `processValueAddedBatch`, replace the `flowerSource ? … : profile.grade` expression with a single persisted-source ceiling: derive `finishedGrade` from `source.grade` when it is a published grade, else from persisted `storageLossPct`/`bruisePct`/`chillingPct` capped by `PROCESSING_LINES.canning.grade`; carry `source.storageQuality` for produce as the flower branch already does (`:1126-1128`). Put the shared produce-grade derivation in a dependency-free module (e.g. `src/farmbench/engine/crop-quality.ts`, alongside `harvestGradeForCrop :2738-2745`) and have both `postharvest.ts#postharvestProduceGrade :107-126` and `value-added-processing.ts` call it — do **not** import `postharvest.ts` into `value-added-processing.ts`, because `postharvest.ts:40-42` already imports from `value-added-processing.ts`. Keep `ignoredArgs` behavior for caller labels.
- **Positive regression:** process a graded potato lot whose `postharvestProduceGrade` is `B`; the minted `processed_canning` lot has grade `B` (or a documented preserved-equivalent ceiling), not `preserved`, and `storageQuality` is present.
- **Negative regression:** a lot with `storageLossPct ≥ 25%` or `chillingPct > 0` cannot yield a grade better than `C`/`chilled` at any outlet; a caller-supplied `grade: 'artisan'` still appears only in `ignoredArgs`.

## F-02 (High) — Phantom `decommission_processing_line` hint; dead helper blocks salvage/replacement

- **Where:** `src/farmbench/tools/registry/structures.ts#structureInUse :73-84` emits `enablingTool: 'decommission_processing_line'`; `sell_structure` handler at `:218-230`; `src/farmbench/engine/value-added-processing.ts#decommissionProcessingLine :836-883` has **no caller**; `registry.ts#TOOL_BY_NAME :908-917` has no such entry.
- **Evidence:** a canning line and its NAV structure share one id (`value-added-processing.ts:560-574`, `:776-783`). `sell_structure` refuses while the line is live and points the agent at a tool that does not exist. `decommissionProcessingLine` removes only the line, retains the structure (`:831-834`), and `buildProcessingLine` derives a new id from `lines.length + 1` (`:758`); if the helper were wired, a decommission + same-day rebuild would append a second structure with the same id and trip `assertUniqueIds` (`src/farmbench/engine/state/invariants.ts:1370-1373`). The advertised recovery capability is dead; this is also the only path to salvage the 3,200,000¢ structure.
- **Exact fix:** register a `decommission_processing_line` tool (field_work or operations, M/A/E, args `lineId`/`line_id`) whose handler calls `decommissionProcessingLine(state, lineId, state.clock)`; keep the `sell_structure` hint once the name resolves. In `buildProcessingLine`, replace `lines.length + 1` with a persisted line-id high-water (e.g. `nextSequenceAfter('VAL-LINE', lines, valueAdded?.lineSequence)`) so a retained structure id can never be reused; persist `lineSequence` in `ValueAddedState` and validate it in `state/invariants-extra.ts#assertValueAddedState`. Apply the analogous fix to `decommission_postharvest_line` if that hint is kept in scope.
- **Positive regression:** build a canning line → `sell_structure` returns `PRECONDITION_FAILED` with a now-registered enabling tool → call it → `sell_structure` settles at `auctionSettlement(resaleValueCents)` with balanced ledger; alternatively rebuild yields a new, unique `VAL-canning-…` id.
- **Negative regression:** attempting `sell_structure` while the line is live still posts no cash; a rebuild without decommission returns `ALREADY_INSTALLED`; a decommission + rebuild leaves `state.structures` ids unique and passes `assertStateInvariants` on the next tick.

## F-03 (Medium) — No batch idempotency key

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch :887-893`; tool handler `src/farmbench/tools/registry/value-added-processing.ts:117-174`.
- **Evidence:** the handler reads only `lineId`, `lotId`, `packaged`. Two identical successful calls consume more raw quantity (`:1050-1054`), mint two distinct `VAL-LOT-…` rows (`:1055-1066`, `:1113-1130`) and post the transformation cost twice through plain `postLedgerEntry` (`:1086-1105`). Dispatcher call-id idempotency only blocks an identical replay keyed by content hash; a fresh call with the same args is a new batch by design.
- **Exact fix:** add an optional `batchKey` argument to `processValueAddedBatch` and to the `process_value_added_batch` tool (and to `VALUE_ADDED_HANDLER_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME`); persist it on `ProcessingBatchState` and in a bounded `ValueAddedState.batchKeys` set; refuse a repeat before any mutation with `DUPLICATE_BATCH` (register the code in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`). Switch the batch ledger posting to `postOnceKeyedLedgerEntry` keyed by `batchKey` as a second guard.
- **Positive regression:** `batchKey: 'canning-2026-04-01-a'` processes one batch and records the key.
- **Negative regression:** repeating the same key returns `DUPLICATE_BATCH` with the original `state` object; raw lot quantity, batch count, ledger and cash are byte-identical; the dispatcher's generic hash lock is not required for this guarantee.

## F-04 (Medium) — `sell_product` has no finished-lot selector

- **Where:** `src/farmbench/tools/registry/markets.ts#sell_product :918-960` and `#sellFinishedGoodLot :154-288` (lot choice at `:180-193`).
- **Evidence:** the finished-good branch reads `product`/`quantity` only; the lot is picked as `saleableLots.find(quantity ≥ requested) ?? saleableLots[0] ?? lots[0]`. By contrast `sell_direct` resolves a named lot (`market-channels.ts:592-620`). A supplied `lotId` to `sell_product` is not read by the finished-good branch and is not added to `ignoredArgs` (`:942-947`), so it is silently dropped despite being declared in the shared schema (`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS :1215-1217`).
- **Exact fix:** in `sell_product`'s finished-good branch, resolve `lotId`/`inventoryLotId`/`lot_id` through `stringArgAny` (as `sell_direct` does) and pass it as an optional target to `sellFinishedGoodLot`; there require the lot to exist, have `productId === product`, positive quantity, and pass `finishedGoodSaleGate`/`gradedLotSaleGate`, else return `NO_SUCH_LOT`/`UNKNOWN_LOT`. Record the consumed key in `VALUE_ADDED_HANDLER_ARG_KEYS`/`AUDITED_TOOL_ARG_KEYS` and echo it in the result so a supplied id is honoured or echoed, never dropped.
- **Positive regression:** with two `processed_canning` lots of different ages, naming the older lot sells that exact `lotId`.
- **Negative regression:** naming an unknown or already-sold lot returns `NO_SUCH_LOT` with no cash/ledger/inventory change and no fallback to a different lot.

## F-05 (Medium) — 365-day shelf-life spoilage is unreachable in a 365-day horizon

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.canning.shelfLifeDays :90`, `#advanceProcessingNight :1202-1208`; `src/farmbench/engine/clock.ts#initialClock :77`.
- **Evidence:** opening `now` is day 1 of year 0 and the horizon's largest `now` is 365, while a canning batch produced on day `d` expires at ordinal `d + 365 ≥ 366` (day 1 of year 1 or later; packaged batches at `d + 372`). Therefore no canning batch can be written down or disposed inside the single-season horizon. The mechanic is real but only consequential across a year boundary; source arithmetic proves the impossibility, it does not prove runtime success.
- **Exact fix:** keep the 365-day profile (a long-shelf-life line is intended) but make the cross-year deadline explicit in the in-horizon observation: in `registry/value-added-processing.ts#get_value_added_status` batch/finished-lot readout (`:190-209`, `:242-300`) publish `expiryYearIndex`/`expiryDay` from `cropYearDeadline(batch.producedYearIndex*365 + batch.producedDay + batch.shelfLifeDays)`, and in `observe-alerts.ts#valueAddedAlerts` suppress a `pending_expiry` row whose due year is beyond the current year while retaining the Night deadline mirror (`recordNightNotice :348-389`). Add a two-season regression driver for the write-down; document the cross-year reachability in `lat.md/crop-operations.md#Value-added processing` in a later doc-only change.
- **Positive regression:** a batch produced on day 1 of year 0 shows `expiryYearIndex: 1, expiryDay: 1` in `get_value_added_status`, and a continuation into year 1 settles the 60% write-down and `VALUE_ADDED_BATCH_EXPIRED` notice.
- **Negative regression:** no in-year expiry alert or write-down is emitted for a canning batch during year 0; the soils/cash/NAV of a no-spoilage season are unchanged.

## F-06 (Low) — Ambiguous `UNKNOWN_ID` and incomplete raw-input disclosure

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch :896` (unknown line) and `:899` (unknown lot); tool description `src/farmbench/tools/registry/value-added-processing.ts:115-116`.
- **Evidence:** both failures return the same `UNKNOWN_ID` with no discriminator. The description says "a raw kg lot or flower bunch lot" and tells the agent to source milk/meat with `manage_livestock` or flowers with harvest; it never names the produce aliases (`potato`, `tomato`, `carrot`, `onion`, `cabbage`, `lettuce`, `pumpkin`, `sugar_beet`) or that harvested produce lots arrive in `cwt` and are converted by `RAW_UNIT_KG` (`value-added-processing.ts:216-226`, `:257-285`).
- **Exact fix:** return `UNKNOWN_LINE` / `UNKNOWN_LOT` from the two branches and register both codes in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES`; include the failing id in `data`. Extend the tool description with the produce alias list and the `kg`/`cwt`/`lb` conversion note.
- **Positive regression:** a bad `lineId` returns `UNKNOWN_LINE` naming the line id; a bad `lotId` returns `UNKNOWN_LOT` naming the lot id.
- **Negative regression:** a valid line and a harvested `potato` lot in `cwt` are still accepted and produce `processed_canning`; a cull/refused lot still routes to the disposal exit.

## F-07 (Low) — Expired finished goods get an inconsistent recovery hint at `sell_direct`

- **Where:** `src/farmbench/tools/registry/market-channels.ts:886-889` (`EXPIRED_PRODUCT` → `enablingTool: 'get_food_safety_status'`); compare `src/farmbench/tools/registry/markets.ts:239-250`, `registry/value-added-processing.ts:280-285`, `observe-alerts.ts:2260` and `value-added-processing.ts#gradedLotSettlementBlock :527-545` (all name `dispose_expired_finished_good`).
- **Evidence:** every outlet enforces the same `finishedGoodSaleGate`, but a direct-channel rejection points to a diagnostic tool that cannot remove the expired lot, while the status tool, `sell_product`, the food-bank path and spoilage notices point to the disposal tool. An agent following the direct hint cannot recover in one step.
- **Exact fix:** in `market-channels.ts`, set `enablingTool: 'dispose_expired_finished_good'` when `block === 'EXPIRED_PRODUCT'` (keep `process_value_added_batch` or `get_food_safety_status` for withdrawal/traceability blocks); mirror the same mapping in `src/farmbench/engine/market-system.ts:1612-1620` where the gate currently names `process_value_added_batch` for all blocks.
- **Positive regression:** an expired `processed_canning` lot rejected by `sell_direct` names `dispose_expired_finished_good`, and calling that tool clears the lot and batch.
- **Negative regression:** a withdrawal-blocked finished lot still names `get_food_safety_status`/`process_value_added_batch` and cannot be sold; a fresh lot still sells unchanged.

---

## Resolved since prior audit (source-verified, do not re-report as open)

These are **historical** resolutions from the prior audit and the prompt's post-remediation notes, re-checked against current source:

- **CF1–CF5.** Repeat build returns `ALREADY_INSTALLED` before posting (`value-added-processing.ts#buildProcessingLine :749-751`); the lien gate keys the resolved lot id (`markets.ts:208-211`, `market-channels.ts:766-768`, `:818-820`); repeat source lineage is refused (`postharvest.ts#processHarvestLot :519-535`); status publishes `PROCESSING_LINES` profiles (`registry/value-added-processing.ts:241`); spoilage posts one cash-neutral `losses`/`inventory` entry per Night (`value-added-processing.ts#advanceProcessingNight :1225-1252`).
- **PH-02 / PH-04.** `postharvest.ts#postharvestProduceGrade :107-126` and `crop-quality.ts#harvestGradeForCrop :2738-2745` derive grade from persisted lot/crop state; no caller price argument exists in those paths.
- **`VALUE_ADDED_PENDING_EXPIRY_DAYS`.** Now exported at `observe-alerts.ts:2226` and used by `valueAddedAlerts` pending rows at `:2241-2249`.
- **CL-01 / CL-02.** Both benches charge `minutesPerKg × kg × cents-per-minute` with no `/60` (`value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE :398`, `:1019-1024`; `postharvest.ts:594-600`), and finished goods are not capped at book value at sale (`market-channels.ts:1204-1211`, `markets.ts#sellFinishedGoodLot :251-267`).
- **Not resolved (historical → current open):** CL-04 = F-01, CL-05 = F-03, CL-06 = F-04; economics still not runtime-probed.
