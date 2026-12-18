# Stage 4 — Shelf life and spoilage (`advanceProcessingNight`, butter)

Verdict: **Fully functional**. All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed / called | Pass | `advanceProcessingNight` is a real exported engine function (`value-added-processing.ts#advanceProcessingNight`, `:1196-1305`) and is invoked unconditionally in the shared Night pass `labor-system.ts#runNightDomainPasses` (`:533`); that helper runs on hired-crew and owner-only farms (`:628`, `:1174`) | source-verified |
| Effective — ageing | Pass | `now = yearIndex×365 + day`; expiry ordinal `producedYearIndex×365 + producedDay + shelfLifeDays`; butter's 45-day life from `PROCESSING_LINES.butter` (`:77`), extended +7 when `packaged` (`:1074-1075`) | source-verified |
| Effective — spoilage share | Pass | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:294`) applied once to each expired, unspoiled output lot (`:1221`, `:1230`, `:1256-1265`); `batch.spoiled` stamped true (`:1271-1275`) | source-verified |
| Settled / cash-neutral | Pass | One balanced `losses` debit / `inventory` credit for the write-down total (`:1225-1252`); cash unchanged; a spoiled batch is excluded from later passes (`:1206-1208`) — **CF5 resolved** | source-verified |
| Notices / deadlines | Pass | One id-keyed expiry notice per settled batch plus a `VALUE_ADDED_EXPIRY_DEADLINE` notice 7 days ahead; `recordNightNotice` mirrors deadlines on the deadline wall and updates rather than duplicates by id (`:348-389`, `:1279-1303`) | source-verified |
| Recoverable | Pass | Expired notice names `dispose_expired_finished_good`; `disposeExpiredFinishedGood` writes off remaining book value and posts the once-keyed disposal cost (`LOT_DISPOSAL_COST_CENTS`) while freeing the batch (`:1308-1382`) | source-verified |
| Durable across year boundary | Pass | Absolute-day ordinals and `cropYearDeadline` (`:331-340`) keep expiry and notices valid across the day-365 rollover; `batchSequence` is not recycled when a batch is pruned | source-verified |

## Complete trace

- **Public tool / action:** none at this stage — Night-only. The visible surface is `get_value_added_status` (read) and `dispose_expired_finished_good` (recovery).
- **Registration / availability:** `dispose_expired_finished_good` is a single `markets` entry, `M/A/E` (registry `:306-325`), routed to `engine/postharvest.ts#disposeExpiredGradedLot` for `*-GRADED` ids or `disposeExpiredFinishedGood` for processed lots.
- **Handler / engine mutation:** `advanceProcessingNight` returns early when no batches, no expiry and no pruned records (`:1214-1220`); otherwise mutates inventory values, batch `spoiled` flags and notices, and posts one ledger entry.
- **Scheduler / Night caller:** `labor-system.ts#runNightDomainPasses:533`, after reproduction and before flower/postharvest passes; `runTick` orders the `labor` system slot in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`).
- **Persisted state / invariant:** `ProcessingBatchState.spoiled`, `lot.valueCents`; `assertValueAddedState` accepts boolean spoilage and bounded shelf life; summary + full invariants run after the tick (`tick.ts:109-118`).
- **Observation / alert:** `valueAddedAlerts` spoilage row and `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` pending rows (`observe-alerts.ts:2226-2301`); deadline notices reach the wall via `recordNightNotice`.
- **Ledger / NAV:** inventory bucket falls by the haircut, losses bucket rises; NAV reconciles; no cash minted.
- **Repeatability:** an already-spoiled lot is never written down twice; a second Night with no new expiry is a no-op. No runtime replay was probed.
