# Stage 3 — Batch processing and lot minting (`process_value_added_batch`, butter)

Verdict: **Partially functional** (F-01, F-02, F-10, F-11). All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | One entry `tools/registry/value-added-processing.ts#process_value_added_batch` (order 145.2, `field_work`, `M/A/E`, `:108-176`); handler keys `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`; caller `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` echoed in `ignoredArgs` (`:159-164`); price-like keys filtered from the schema (`input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`) | source-verified |
| Reachable | Pass | Requires an owned line, a real raw lot, non-zero quantity, accepted raw product (`rawInputProductId('milk') === 'milk'`), no active withdrawal on the source herd, remaining daily capacity, cash for labour+energy, and positive source provenance (`value-added-processing.ts#processValueAddedBatch`, `:894-1038`) | source-verified |
| Executed | Pass | `consumeInventoryQuantity` draws only `consumedUnits` (`:1050-1054`); batch ids `VAL-BATCH-<seq>` via `nextSequenceAfter` (`:1055-1062`); output lot `VAL-LOT-<lineId>-<year>-<day>-<seq>` with `productId: processed_butter` and `unit: 'kg'` (`:1060`, `:1114-1119`) | source-verified |
| Yield / quantity authority | Pass | `outputKg = floor(consumedKg × 0.045 × 1000)/1000` (`:1011`); capacity `180 kg/day` (`:956-971`); handler has no quantity or price argument, so neither is caller-settable | source-verified |
| Effective / persisted | Pass | Batch stores kind, dates, shelf life, `processedKg`, provenance `sourceLotId`, inherited withdrawal tick; valueAdded counters store monotonic `batchSequence`, `processedDayKey`, `processedTodayKgByLine` (`:1061-1081`, `:1137-1154`) | source-verified |
| Ledger / NAV | Pass | Labour `round(consumedKg × 9 × 25)` + energy `round(consumedKg × 260)` + optional packaging debited to `inventory`, credited to `cash`; output book value = consumed source value + weaned premium + total cost (`:1019-1054`, `:1086-1105`) | source-verified |
| Settlement / invariant | Pass | Chain audit recorded with duty `VALUE_ADDED_PRODUCTION_DUTY_ID`; `assertValueAddedState` validates batch ids, day range, shelf life, spoilage flag and sequence high-water mark (`invariants-extra.ts:981-1008`) | source-verified |
| Observable | Pass | Result discloses `id`, `costCents`, `processedKg`, `outputKg`, `remainingSourceQuantity`, `remainingCapacityKg`, provenance and value (`:1165-1188`) | source-verified |
| Finished grade | **Partial** | Output grade is the line's static `profile.grade` (`'artisan'`) for all non-flower raw lots (`:1120-1125`); persisted source grade/quality and postharvest grade never reach the batch — F-01 / F-04 | source-verified |
| Idempotency | **Fail** | No batch key argument or once-record; a retry after a partially consumed lot charges and mints a second batch — F-02 | source-verified |
| Guard result codes | **Partial** | `NO_PROVENANCE` (`:1036-1037`) is absent from `tools/tool-codes.ts`, so the dispatcher escalates this legitimate refusal to `HARNESS_ERROR` (`runner/dispatcher.ts#invokeToolCore`, `:1575-1588`) — F-10 | source-verified |
| Schema parity | **Partial** | `quantity`/`quantityKg` are merged into the provider schema by `COMMON_TOOL_ARG_KEYS` (`:1275-1276`, `:1401-1419`) but are silently ignored by this handler and not echoed — F-11 | source-verified |

## Complete trace

- **Public tool / action / schema:** `process_value_added_batch`; aliases `line_id`, `lot_id`; optional `packaged`; price keys rejected; `quantity` expressed but unused.
- **Registration / availability:** single entry at order 145.2, `field_work`, phases `M/A/E`; no `available` predicate. An owned butter line, a milk lot, cash and capacity are enforced in the handler, not by an availability predicate.
- **Handler:** `tools/registry/value-added-processing.ts:117-174` → `processValueAddedBatch(state, lineId, lotId, state.clock, packaged)`.
- **Engine mutation:** raw lot decremented; `processed_butter` lot minted with fractional kg; batch record and daily counters posted; balanced transformation-cost ledger; chain-audit record.
- **Scheduler / Night:** none at processing; the resulting batch is aged by `advanceProcessingNight` (stage 4).
- **Persisted state / invariant:** `ProcessingBatchState` (`:576-596`), `ValueAddedState` (`:668-678`); validated by `assertValueAddedState`.
- **Observation / alert:** `get_value_added_status`, `valueAddedObservation`, `valueAddedAlerts` (stage 7).
- **Ledger / NAV:** cost capitalised into the finished lot; book value exceeds the register realisation (stage 9 / F-06).
- **Repeatability:** the second cycle works on a fresh raw lot; a repeat of the *same* call is not idempotent (F-02).
- **Raw-lot prerequisite (source-verified):** the canonical opening has only a layer herd (`engine/scenario.ts#LIVESTOCK`, `:223-237`) and no dairy parlor in `equipment.json#starting_fleet` (`:1001+`). A butter batch therefore requires the agent to first establish a dairy herd and a milking parlor and then `manage_livestock action:collect product=milk unit=kg`; the tool description discloses this (`:115-116`). No runtime reachability is claimed.
