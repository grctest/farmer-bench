# Stage 3 — Batch processing and lot minting

Verdict: **Partial** — a real raw lot is consumed, yield and ids are engine-derived, and caller quantity/price are refused; but the finished grade is the line's static `preserved` label (High F-01) and there is no batch idempotency key (Medium F-03). All current claims **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | One `process_value_added_batch` tool (field_work, M/A/E) | source-verified | `registry/value-added-processing.ts#valueAddedToolEntries :108-176` |
| Reachable | Needs an owned line id and an existing positive-quantity raw lot with an accepted product id; daily capacity and cash gates; no caller-forged quantity/price | source-verified | `value-added-processing.ts#processValueAddedBatch :894-1038` |
| Executed | Handler → `processValueAddedBatch` → `consumeInventoryQuantity` + ledger + `recordChainAudit` | source-verified | `registry/value-added-processing.ts:117-174`; `value-added-processing.ts:887-1190` |
| Effective | Output kg = `floor(consumedKg × 0.9 × 1000)/1000`; minted as `processed_canning`, unit `kg`, id `VAL-LOT-<lineId>-<year>-<day>-<seq>`; batch id `VAL-BATCH-<seq>` | source-verified | `processValueAddedBatch :1011`, `:1055-1066`, `:1113-1130` |
| Caller proof | Handler reads only `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`; price keys echoed in `ignoredArgs`; price/attestation aliases filtered from provider schema | source-verified | `registry/value-added-processing.ts:117-138`, `:159-172`; `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS :752-762` |
| Settled | Labour + energy (+ optional packaging) posted `inventory` debit / `cash` credit; finished lot value = consumed raw book value + weaned premium + transformation cost, never register-price minted | source-verified | `processValueAddedBatch :1019-1048`, `:1082-1105` |
| Observable | Result discloses processed/output kg, source and remaining quantity, remaining capacity; `get_value_added_status` lists batches and finished lots | source-verified | `processValueAddedBatch :1165-1188`; `registry/value-added-processing.ts:188-300` |
| Repeatable | **No idempotency key**: two identical calls mint two lots, consume more raw stock and post the cost twice | source-verified | `processValueAddedBatch :887-893`, `:1055-1066`, `:1086-1105` (F-03) |
| Grade truth | Finished lot uses `profile.grade` (`preserved`) for every non-flower source, including graded post-harvest produce | source-verified | `processValueAddedBatch :1120-1128` (F-01) |

## Complete trace

- **Public tool/action and exact schema.** `process_value_added_batch`, action `process_value_added_batch`, field_work, M/A/E (`registry/value-added-processing.ts:109-116`). The description states caller grade/price keys are ignored and a raw kg lot or flower bunch lot is accepted. Provider-facing schema is the generated closed fallback: handler key `packaged` (`input-schema-fallbacks.ts#VALUE_ADDED_HANDLER_ARG_KEYS :238-242`) plus `COMMON_TOOL_ARG_KEYS` (`lineId`, `lotId`, `quantity`, `grade`, …). Caller price aliases (`priceCents`, `priceCentsPerKg`, `price`, …) are removed by `fallbackArgKeysFor`'s `REJECTED_PRICE_ARG_KEYS` filter (`:1401-1420`).
- **Registration / availability predicate.** Single entry at order 145.2; admitted and phase-gated like stage 1 (`registry.ts#availableToolsForState :1054-1088`). It is not gated on an installed line — a call with an unknown `lineId` is a handler refusal, not a hidden state requirement.
- **Handler.** `registry/value-added-processing.ts:117-174`: resolves `lineId`/`lotId` aliases; runs the paid disposal exit for refused perennial/flower lots first (`:121-130`); passes `packaged` through; on failure echoes `lineId`, `lotId` and, for `EXPIRED_PRODUCT`, `enablingTool: 'dispose_expired_finished_good'` (`:139-150`); on success echoes result data, a `redirect: ['sell_direct']` for canning/freezing, and `ignoredArgs` for any caller grade/price keys present (`:152-173`).
- **Engine mutation.** `processValueAddedBatch` (`value-added-processing.ts:887-1190`): resolves line and source (`UNKNOWN_ID`), refuses an expired graded source (`:903-908`), non-positive quantity (`:909`), non-positive kg (`:918-920`), an input product outside `inputAliases` (`:921-930`), a source-herd withdrawal (`:940-949`), zero remaining daily capacity (`:960-970`), the 24-batch cap (`:972-974`), non-integral/overflow unit math (`:975-1010`), non-positive yield output (`:1011-1018`), insufficient cash (`:1029-1031`), and a valueless source (`:1036-1038`). Success: `consumeInventoryQuantity` (`:1050-1054`), deterministic `VAL-BATCH-<seq>` / `VAL-LOT-<lineId>-<year>-<day>-<seq>` ids (`:1055-1066`), a `ProcessingBatchState` with shelf life 365 days (372 if packaged) and inherited withdrawal tick (`:1061-1081`), ledger posting (`:1086-1105`), minted lot (`:1113-1130`), and updated per-line daily kg counter (`:1137-1154`). A `VALUE_ADDED_CHAIN` audit record is written with `evidenceTool: 'process_value_added_batch'` (`:1109-1164`).
- **Scheduler/Night caller.** Batch processing is synchronous; there is no work order. The resulting lot is aged by `advanceProcessingNight` from `engine/labor-system.ts#runNightDomainPasses :533` (stage 4).
- **Persisted state and invariants.** Batch in `extendedSystems.valueAdded.batches`, lot in `state.inventory`, `batchSequence` high-water mark and `processedDayKey`/`processedTodayKgByLine` counters (`ValueAddedState :668-678`). `assertValueAddedState` caps batches at `MAX_PROCESSING_BATCHES = 24`, enforces unique/`VAL-BATCH-<n>` ids, valid `producedDay` 1..365, `shelfLifeDays ≥ 1`, boolean `spoiled`, and `batchSequence ≥` highest live suffix (`invariants-extra.ts:981-1008`), called from `invariants.ts:158`.
- **Observation/alert.** `recordNightNotice` expiry and cure notices (`value-added-processing.ts:1279-1303`); `valueAddedAlerts` pending-expiry rows (`observe-alerts.ts#valueAddedAlerts :2229-2301`); `get_value_added_status` batch/finished-lot readout (`registry/value-added-processing.ts:188-300`).
- **Ledger/NAV settlement.** Labour = `consumedKg × 14 × 25¢/min` = 84,000¢ at full 240 kg/day; energy = `consumedKg × 310` = 74,400¢/day; packaging = 3¢/kg if requested. These post once per successful call to `inventory`/`cash` (`:1086-1105`); finished lot value enters the `inventory` NAV bucket once (`scoring.ts:771-803`). The register price (1,200¢/kg) is deliberately **not** capitalised at booking — `valueCents = consumedValueCents + weaned premium + totalCost` (`:1039-1048`).

## Failure paths (source-verified)

| Condition | Code | Non-destructive? |
|---|---|---|
| Unknown line / unknown lot | `UNKNOWN_ID` (`:896`, `:899`) | Yes — original state returned; two distinct failures share one code (Low F-06) |
| Expired graded raw lot | `EXPIRED_PRODUCT` + enabling tool (`:903-908`) | Yes |
| Non-positive quantity / kg / yield output | `INVALID_QUANTITY` (`:909`, `:918`, `:1012`) | Yes |
| Wrong input product | `UNKNOWN_PRODUCT` (`:929`) | Yes |
| Source-herd withdrawal | `WITHDRAWAL_BLOCKED` (`:948`) | Yes |
| No daily capacity / 24-batch cap / insufficient cash / valueless source | `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NO_PROVENANCE` (`:961`, `:972`, `:1029`, `:1036`) | Yes |
| Duplicate batch (repeat identical call) | **No guard** — mints another lot, consumes more raw stock and reposts cost | No — High-value state changes (F-03) |

## Resulting findings

- **F-01 (High)** static finished grade, `value-added-processing.ts:1120-1128`.
- **F-03 (Medium)** no idempotency key, `value-added-processing.ts:887-893`.
- **F-06 (Low)** ambiguous `UNKNOWN_ID`, `value-added-processing.ts:896-899`.

## Limits

- Source-derived output math was read, not executed; no dispatcher probe was run.
- Tool description omits produce/cwt raw-lot sourcing for canning (Low F-06, second part); the engine itself accepts `cwt` through `RAW_UNIT_KG` (`value-added-processing.ts:257-285`) and harvest lots use crop ids with `unit: stand.yieldUnit` (`crop-completion-harvest.ts:1407-1441`).
