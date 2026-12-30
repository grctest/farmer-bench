# Stage 4 — Bouquet / wreath / dry batching

## Scope

`process_value_added_batch` with `rawInputProductId`, yield ratio, integer kg quantities,
labour/energy charges, per-line/day capacity, bounded batch count and positive-quantity
`processed_*` lots; verify rejection rollback and confirm `bouquet`, `wreath` and `dried_flowers`
mint `processed_bouquet` / `processed_wreath` / `processed_dried_flowers` lots.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Step | Public tool / action | Schema / registration | Availability | Handler → engine | Persisted state + invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Batch call | `process_value_added_batch` (order 145.2, `field_work`, phase `M/A/E`) | generated closed schema (`lineId`, `lotId`, `packaged` via `VALUE_ADDED_HANDLER_ARG_KEYS`); caller `grade`/`price*`/`valueCents` echoed in `ignoredArgs` | no `available` predicate | `processValueAddedBatch` | creates `ProcessingBatchState` + `VAL-LOT-<lineId>-<year>-<day>-<seq>` | `get_value_added_status` batches/finished lots; `get_observation.valueAdded` | `postLedgerEntry` once-keyed `VALUE-ADDED-COST:<batchId>`: debit `inventory` / credit `cash` for labour+energy+packaging | `src/farmbench/tools/registry/value-added-processing.ts:116`, `src/farmbench/engine/value-added-processing.ts:945` | `source-verified` |
| Raw-input gate | — | — | — | `rawInputProductId(source.productId)` accepted when it equals `profile.inputProductId` or is in `inputAliases`, else `UNKNOWN_PRODUCT` | no mutation | refusal code | none | `value-added-processing.ts:1007-1017`, `:252` | `source-verified` |
| Yield ratio / output quantity | — | — | — | `outputKg = floor(consumedKg × yieldRatio × 1000)/1000`; `outputKg <= 0` → `INVALID_QUANTITY` | lot quantity must be positive; fractional kg allowed | status `outputKg`, `processedKg`, `remainingSourceKg` | output value = raw consumed value × grade factor + weaned premium + total cost | `value-added-processing.ts:1076-1140` | `source-verified` |
| Integer bunch intake | — | — | — | `consumedUnits` for `unit === 'bunch'` is `floor(minimumUnits)`; `consumedKg` re-derived from integer bunches | raw bunch count stays integer; `consumeInventoryQuantity` floors at lot quantity | `sourceUnit: 'bunch'` in result | raw value pro-rated by consumed units | `value-added-processing.ts:1060-1078` | `source-verified` |
| Labour / energy / packaging charges | — | `packaged` optional boolean | — | labour `round(consumedKg × minPerKg × 25)`, energy `round(consumedKg × energyCentsPerKg)`, packaging `round(consumedKg × 3)` when `packaged` | `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`; `PACKAGING_COST_CENTS_PER_KG = 3`; +7 days shelf life when packaged | status `costCents`, `packagingCostCents` | single ledger posting | `value-added-processing.ts:299`, `:403`, `:1120-1140` | `source-verified` |
| Per-line/day capacity | — | — | — | `processedDayKey` + `processedTodayKgByLine`; `CAPACITY_EXCEEDED` when remaining ≤ 0 or minimum batch won't fit; partial intake leaves remainder | invariant asserts `processedKg <= capacityKgPerDay` | status `usedTodayKg`, `remainingKg` | n/a | `value-added-processing.ts:1103-1110`, `invariants-extra.ts:1106-1113` | `source-verified` |
| Batch cap | — | — | — | `activeProcessingBatches(...)` filtered to live output lots; `>= MAX_PROCESSING_BATCHES` (24) → `RECORD_CAP_EXCEEDED` | `assertValueAddedState` caps batches at 24 | — | none | `value-added-processing.ts:296`, `:1091` | `source-verified` |
| Positive quantity | — | — | — | lot minted only after `outputKg > 0` and `consumedUnits > 0` | lot `quantity = outputKg > 0`, `unit: 'kg'` | inventory readout | value booked > 0 | `value-added-processing.ts:1076` | `source-verified` |
| Rejection rollback | — | — | — | every rejection returns the original `state`; no partial mutation before checks | — | specific codes (`UNKNOWN_ID`, `EXPIRED_PRODUCT`, `UNSOUND_LOT`, `RESIDUE_HOLD_ACTIVE`, `SALE_REQUIRES_LIEN_RELEASE`, `WITHDRAWAL_BLOCKED`, `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NO_PROVENANCE`) | none | `value-added-processing.ts:945-1120` | `source-verified` |
| Chain audit | — | — | — | `recordChainAudit({chainId:'value-added', dutyId: 'cleanout', status:'complete'})` on success | one audit row per year/day/duty | `get_chain_audit` | none | `value-added-processing.ts:1220-1240`, `chain-audit.ts:165` | `source-verified` |

## Model shape minted for flower lines (source-verified)

`productId = 'processed_' + line.kind` → `processed_bouquet`, `processed_wreath`,
`processed_dried_flowers`; `unit: 'kg'`; `grade` = persisted flower grade when the source was a
flower lot (e.g. `florist_a`), else the profile grade (`bouquet`/`wreath`/`dried`); `processedFromLotId`
= raw lot id; `storageQuality` copied from the flower source; `residueTestResult` copied when
present. Batch carries `lineId`, `outputLotId`, `sourceLotId`, `sourceGrade`, `sourceValueCents`,
`shelfLifeDays` (+7 if packaged), `spoiled: false`, `processedKg`, optional `packagingState`.

## Notes and gaps

- One deliberate side effect outside the pure rollback path: the tool's
  `disposeRefusedLotForProcessing` disposes a cull flower lot (`QUALITY_REFUSED`) before calling
  `processValueAddedBatch`, so a cull lot is removed rather than processed. This is documented and
  not a rollback failure.
- Packaging is a boolean + flat charge (VA-04).
- Salable finished goods from the flower lines cannot enter `florist_direct` (VA-11).

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass |
| Reachable | Pass — an owned line plus a flower bunch lot reaches the path; `rawInputProductId` maps both flower crops to `flower` |
| Executed | Not runtime-probed; source shows validation → engine mutation wiring |
| Effective | Pass — yield, costs, grade and dated shelf life persist; output quantity is positive |
| Observable & recoverable | Pass — rejection codes are specific and non-destructive; status readout reports batches and `enablingTool` |
| Settled & durable | Pass — one ledger posting per batch, value capitalised into inventory, chain audit row persisted |
| Repeatable & economical | Partial — second batch works (sequence high-water, pruned batches); economics not assessed |
