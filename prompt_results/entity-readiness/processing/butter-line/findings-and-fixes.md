# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/processing-02-butter-line.md`. Method: static source
verification. Evidence class `source-verified` only — runtime behaviour was not
re-probed.

Severity: **Critical** core-loop blocker / state corruption / harness crash / money
mint · **High** advertised capability dead, materially misleading, economically
exploitable or major compliance gap · **Medium** partial mechanic, hidden state or
material agent friction · **Low** localized schema/document/helper drift.

## Ranked findings

| Id | Severity | Finding | Fix (exact symbol) |
|---|---|---|---|
| H-01 | High | `PROCESSING_LINES.butter` is structurally loss-making at its published parameters: labour+energy per output kg = `(9 × 25 + 260) / 0.045 = 10,777.8¢` vs a `salePriceCentsPerKg` of 9,500¢ (raw milk adds another 930.8¢ per output kg). The in-file claim that each price recovers raw+labour+energy "leaving a modest margin" is false; butter cannot be sold profitably through any outlet. | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (butter profile) — raise `salePriceCentsPerKg` to ≥ 12,000¢/kg or redefine `labourMinutesPerKg`/`energyCentsPerKg` as cost per output kg; add a per-line margin assertion (`salePriceCentsPerKg` > `(labourMinutesPerKg × 25 + energyCentsPerKg) / yieldRatio`). |
| M-01 | Medium | `process_value_added_batch` has no idempotency key (CL-05). A retried call in a later round without a dispatcher `callId` re-executes, mints a second `VAL-BATCH-*`, consumes more of the raw lot and re-charges labour+energy. | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` — accept an optional `idempotencyKey`, persist `ProcessingBatchState.idempotencyKey`, and return the existing batch (same `data`) when the key is already present; wire the key through `valueAddedToolEntries.process_value_added_batch`. |
| M-02 | Medium | Expiry recovery hints disagree and do not name the working tool: `sell_direct` maps `EXPIRED_PRODUCT` to `get_food_safety_status` (`market-channels.ts:922-925`), specialty contracts and Night settlement map it to `process_value_added_batch` (`markets-specialty.ts:1016`, `market-system.ts:1791`), and `sell_product` returns no `enablingTool` (`markets.ts:256`). The only valid recovery is `dispose_expired_finished_good`. | Map every `EXPIRED_PRODUCT` block to `dispose_expired_finished_good` in `sell_direct` (`tools/registry/market-channels.ts:916-930`), `sellFinishedGoodLot` (`tools/registry/markets.ts:255-263`), `tools/registry/markets-specialty.ts:1007`, and the Night gate in `engine/market-system.ts:1793`. |
| M-03 | Medium | Butter inherits the raw milk grade through `gradeMultiplier(source.grade)`, but `premium`/`utility` are unknown to `GRADE_DISCOUNTS` (0.95) while `standard` is the beef-carcass 0.28 entry (0.72). Standard milk therefore loses 28% of its raw value in the batch, utility loses only 5%, and the finished lot is labelled with a non-dairy grade (`premium`/`standard`/`utility`) instead of `artisan`. | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` — derive the raw-quality factor from a dairy-specific multiplier (e.g. `lot.netPriceMultiplier` / a `MILK_GRADE_MULTIPLIERS` table) and keep `PROCESSING_LINES[kind].grade` as the finished-good grade unless a migrated grade table is published. |
| M-04 | Medium | `sell_product` has no lot selector (CL-06): `sellFinishedGoodLot` ignores a caller `lotId` and picks the first saleable lot (or the first lot when none is saleable), so an agent cannot target the oldest butter lot. | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` — accept and validate `lotId`/`lot_id` against `state.inventory` for the named `product`, then apply `finishedGoodSaleGate` and the sale to that lot. |
| M-05 | Medium | `MAX_PROCESSING_BATCHES = 24` is shorter than the 45-day butter shelf life on the per-day capacity. A processor that holds finished butter without selling hits `RECORD_CAP_EXCEEDED` after 24 live batches even though the lot is still within shelf life. | `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_BATCHES` — raise the cap to cover the maximum shelf-life window, or have `activeProcessingBatches` exclude spoiled batches before the cap check (it currently keeps them until disposal). |
| L-01 | Low | `capacityKgPerDay` is consumed raw-kg, not finished output. `get_value_added_status` reports 180 kg/day for butter, while the true output ceiling is 8.1 kg/day. | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` — rename/add `capacityInputKgPerDay` or publish `maxOutputKgPerDay = capacityKgPerDay × yieldRatio` in `get_value_added_status` and `valueAddedObservation`. |
| L-02 | Low | No structured next-step `enablingTool` for unspoiled butter lots or idle lines: `get_value_added_status` only emits `enablingTool` when `batch.spoiled` or for flower lots, and `valueAddedObservation` has no processing/sale hint. | `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` and `engine/observe-alerts.ts#valueAddedObservation` — publish `enablingTool: process_value_added_batch` for idle lines with raw stock and `enablingTool: sell_direct` for unspoiled finished lots. |
| L-03 | Low | `processHarvestLot` (`postharvest.ts:508`) has no produce-class whitelist, so a raw `milk` kg lot can be run through wash_pack/hydro_cooler/grader_sizer, gaining an 18%/12%/22% value premium and a `-GRADED` id that then feeds the butter batch. It does not change the butter register sale price, but it manufactures raw quality. | `src/farmbench/engine/postharvest.ts#processHarvestLot` — gate on the accepted crop/product set (like `rawInputProductId` for value-added lines) and refuse dairy/livestock kg lots. |
| L-04 | Low | `get_value_added_status`'s generated schema admits `lineId`/`batchId`, but the handler ignores them and always returns the entire seam. | `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` — filter `batches`/`lines` by supplied ids or remove the unused keys from `VALUE_ADDED_HANDLER_ARG_KEYS`/fallback table. |
| L-05 | Low | `sell_product` maps `TRACEABILITY_INCOMPLETE` to `RESIDUE_REJECTED` (`markets.ts:258-262`), a misleading refusal code for a missing lineage stamp. | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` — return the engine code directly (or add a dedicated `TRACEABILITY_INCOMPLETE` code) instead of collapsing it. |
| L-06 | Low | The `value_added_line` profit opportunity is offered whenever `cashCents > 0` (`profit-opportunities.ts:515-517`), even though the cheapest line is 1,200,000¢ and butter is 4,500,000¢. | `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` — require `cashCents ≥ cheapest PROCESSING_LINES capitalCents` (or ≥ the cheapest line the farm can actually build). |

## Regression scenarios

Every finding needs a positive and a negative source test. Suggested cases:

- **H-01** — positive: for every `PROCESSING_LINES` kind,
  `salePriceCentsPerKg × yieldRatio > labourMinutesPerKg × 25 + energyCentsPerKg`.
  negative: a shallow-margin line (or butter as-is) fails the assertion rather than
  shipping.
- **M-01** — positive: two identical `process_value_added_batch` calls with the same
  `idempotencyKey` return the same `VAL-BATCH-*` and do not change cash or inventory on
  the second call. negative: a different key mints a second batch.
- **M-02** — positive: a `processed_butter` lot past shelf life returns
  `EXPIRED_PRODUCT` with `enablingTool === 'dispose_expired_finished_good'` from
  `sell_direct`, `sell_product` and specialty. negative: a live lot returns no block.
- **M-03** — positive: a milk lot graded `standard` and one graded `premium` produce
  the same raw-value factor in their butter batch (or a documented dairy ladder) and a
  finished grade of `artisan`. negative: `standard` is no longer scored as 0.72.
- **M-04** — positive: `sell_product` with `lotId` sells that exact butter lot and
  refuses a mismatched product. negative: a missing `lotId` keeps the current
  first-saleable-lot fallback.
- **M-05** — positive: 25 daily butter batches all within shelf life can coexist up to
  the published cap. negative: a 25th live batch still returns `RECORD_CAP_EXCEEDED`
  when the cap is genuinely reached.
- **L-01..L-06** — positive: the readout/schema/opportunity shows the new field or
  code; negative: a farm without the line/raw lot does not advertise the opportunity.

## Resolved in current source (not re-reported)

- CF1–CF5: repeat build refuses `ALREADY_INSTALLED` before the ledger; lien gate keys
  the resolved lot id; repeat source lineage is refused; status publishes profiles;
  spoilage posts one cash-neutral ledger entry.
- PH-02/PH-04: `postharvestProduceGrade` and `harvestGradeForCrop` derive grade from
  lot/crop state, not a caller price argument.
- `VALUE_ADDED_PENDING_EXPIRY_DAYS` drives the pending-spoilage alert.
- CL-01/CL-02: both benches charge `minutesPerKg × kg × CENTS_PER_MINUTE` without a
  `/ 60`, and finished goods are not capped at book value
  (`bookValueIsCostBasisOnly`).
- Audited scope: `butter` line and its lots only.

## Implementation status (2026-01-02)

All 12 findings are implemented and verified by targeted tests. The original
audit findings above are retained unchanged.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| H-01 | High | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (butter `salePriceCentsPerKg` is `13_500`; previously recalibrated in the shared tree) | `tests/unit/engine/value-added-processing.test.ts` ("every published line clears variable cost…", "milk, produce and meat lines recover raw cost…") and `tests/unit/entity-readiness/processing-butter-line.test.ts` H-01 |
| M-01 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (optional `idempotencyKey`, replay lookup, `ProcessingBatchState.idempotencyKey` / `processingCostCents` / `outputValueCents`), `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (forwards key), `src/farmbench/tools/input-schema-fallbacks.ts#VALUE_ADDED_HANDLER_ARG_KEYS` | `tests/unit/entity-readiness/processing-butter-line.test.ts` M-01 (engine + handler + schema) |
| M-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets-specialty.ts` and `src/farmbench/engine/market-system.ts` now map through `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleRefusal` (`dispose_expired_finished_good` for `EXPIRED_PRODUCT`); `sell_direct`, `sell_product`, `community.ts` already used the shared mapping | `tests/unit/agent-sales-readiness-v2-value-added.test.ts` (expiry refusal) and `tests/unit/entity-readiness/processing-butter-line.test.ts` M-02 (specialty settlement) |
| M-03 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` — `MILK_GRADE_MULTIPLIERS` (premium 1.0, standard 0.9, utility 0.8); milk lots use persisted `netPriceMultiplier` first, else the dairy ladder; finished grade stays `PROCESSING_LINES[kind].grade` | `tests/unit/entity-readiness/processing-butter-line.test.ts` M-03 |
| M-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` already accepted/validated `lotId` in the shared tree | `tests/unit/agent-sales-readiness-v2-value-added.test.ts` ("sell_product honours a caller lotId and rejects an unknown one") |
| M-05 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_BATCHES` raised from 24 to 550 (covers the longest published 365-day shelf life × 1.5 cold holding) | `tests/unit/entity-readiness/processing-butter-line.test.ts` M-05 (25 daily batches coexist; full record list still returns `RECORD_CAP_EXCEEDED`) |
| L-01 | Low | Implemented and verified | `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` and `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` publish `capacityInputKgPerDay` and `maxOutputKgPerDay` | `tests/unit/entity-readiness/processing-butter-line.test.ts` L-01 (butter `180 × 0.045 = 8.1` kg/day) |
| L-02 | Low | Implemented and verified | `get_value_added_status` lines emit `enablingTool: process_value_added_batch` when idle with matching raw stock; every finished lot emits `sell_product` (or `dispose_expired_finished_good` when expired/spoiled); `valueAddedObservation` lines emit the same processing hint | `tests/unit/entity-readiness/processing-butter-line.test.ts` L-02 |
| L-03 | Low | Implemented and verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` refuses livestock/dairy products (`livestockProductSpeciesIds`, `honey_extracted`, `processed_*`) with `UNKNOWN_PRODUCT` before any mutation | `tests/unit/entity-readiness/processing-butter-line.test.ts` L-03 |
| L-04 | Low | Implemented and verified | `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` now honours `lineId`/`batchId` filters | `tests/unit/entity-readiness/processing-butter-line.test.ts` L-04 |
| L-05 | Low | Implemented and verified | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` already returns `TRACEABILITY_INCOMPLETE` via `finishedGoodSaleRefusal` (shared tree) | `tests/unit/agent-sales-readiness-v2-value-added.test.ts` ("traceability failure keeps TRACEABILITY_INCOMPLETE…") |
| L-06 | Low | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` requires `cashCents >= MIN_PROCESSING_LINE_CAPITAL_CENTS` (cheapest line = 1,200,000¢) | `tests/unit/entity-readiness/processing-butter-line.test.ts` L-06; stale fixture updated in `tests/unit/engine/enh-w43-observation-visibility.test.ts` |

### Shared-tree environment notes

- `tests/unit/processing-fixes-gates.test.ts` has two unrelated `UNIT_MISMATCH`
  failures from concurrent edits in `src/farmbench/tools/registry/market-channels.ts`
  (not part of this report's changes); the graded-lot refusal tests could not be
  re-run green in this shared working tree.
- `tests/unit/tools/wave-a-schema-fallbacks.test.ts` fails for untouched tools
  (`buy_livestock`, `manage_livestock`) from concurrent schema work.
- `tests/unit/engine/enh-w43-observation-visibility.test.ts` has one unrelated
  `perennial` ranking failure from concurrent relevance changes; the report's
  `value_added_line` fixture was updated to the new capital threshold and passes.

