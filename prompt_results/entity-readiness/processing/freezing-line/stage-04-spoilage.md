# Stage 4 — Shelf life and spoilage (`advanceProcessingNight`)

**Verdict: Fully functional.** All claims source-verified; runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed | Pass | No dedicated public action; `advanceProcessingNight` is an engine Night pass, observed through `get_value_added_status` and alerts. |
| Night caller | Pass | `engine/labor-system.ts#runNightDomainPasses` calls `advanceProcessingNight(next, clock)` at line 533 — inside the shared nightly domain-pass sequence that runs on hired-crew and owner-only farms (`lat.md/machinery-labor.md#Labor`). |
| Ages stock past 180 days | Pass | Batch `shelfLifeDays = profile.shelfLifeDays` (180, +7 if packaged) set at `:1074-1075`; expiry ordinal = `producedYearIndex*365 + producedDay + shelfLifeDays`; `expired` filter at `:1204-1208`. |
| Applies 0.6 spoilage share | Pass | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:294`); expired lots' `valueCents` multiplied by `1 − 0.6` (`:1256-1265`); batches stamped `spoiled: true` (`:1271-1275`). |
| Cash-neutral write-down, once | Pass | One `postLedgerEntry` `debit losses / credit inventory` for the sum of haircuts (`:1225-1252`); `!batch.spoiled` filter prevents a second haircut; `activeProcessingBatches` excludes sold/disposed lots. |
| Expiry notices / deadline wall | Pass | `recordNightNotice` writes one `VALUE_ADDED_BATCH_EXPIRED` receipt per expired batch and a `VALUE_ADDED_EXPIRY_DEADLINE` notice within 7 days (`:1279-1303`); ids are per-batch, so Nights update rather than duplicate. |
| Disposal recovery | Pass | `disposeExpiredFinishedGood` requires `batch.spoiled`, posts once-keyed `losses`/`inventory`/`cash` at `LOT_DISPOSAL_COST_CENTS`, removes lot+batch and frees capacity (`:1308-1382`). |
| Observable | Pass | `get_value_added_status` publishes `spoilageSharePct`, `shelfLifeRemainingDays`, `expired`, `enablingTool: dispose_expired_finished_good`; `observe-alerts.ts#valueAddedAlerts` emits spoilage and pending-expiry alerts. |

## Complete trace

- **Public tool/action**: none that ages stock; recovery action `dispose_expired_finished_good` (`markets`, `M/A/E`).
- **Registration/availability**: `valueAddedToolEntries` order 146.3.
- **Handler**: `disposeExpiredFinishedGood` at `tools/registry/value-added-processing.ts:315-322`; engine aging at `value-added-processing.ts#advanceProcessingNight` (`:1196-1305`).
- **Engine mutation**: inventory `valueCents` haircut, batch `spoiled` stamp, notice + `scheduled` deadline mirror, ledger write-down.
- **Scheduler/Night caller**: `labor-system.ts#runNightDomainPasses:533`; the tick drives this through the normal phase/Night loop (`engine/tick.ts#runTick`).
- **Persisted state/invariants**: inventory value, batch `spoiled`, notices/scheduled deadlines, ledger, cash; `assertValueAddedState` keeps batch caps/ids valid.
- **Observation/alert**: `get_value_added_status`; `observe-views.ts:5074` spreads `valueAddedAlerts`.
- **Ledger/NAV settlement**: balanced `losses`/`inventory` entry — NAV falls exactly by the haircut; disposal adds the published disposal cost to `losses`/`cash`.
- **Evidence class**: source-verified.

**Resolved since prior audit** (CF5): spoilage now posts a single cash-neutral ledger entry (`:1233-1252`). **Resolved**: `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (`observe-alerts.ts:2226`) drives the pending-spoilage alert (`:2241-2249`). No open finding at this stage.
