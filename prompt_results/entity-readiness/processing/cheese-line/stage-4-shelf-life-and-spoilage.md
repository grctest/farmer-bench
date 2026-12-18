# Stage 4: Shelf life and spoilage

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | Spoilage state from `get_value_added_status`; disposal tool `dispose_expired_finished_good` (domain `markets`, `M/A/E`) | `tools/registry/value-added-processing.ts:177-305,306-325` |
| Reachable | Runs unconditionally on hired-crew and owner-only farms via the shared Night pass | `engine/labor-system.ts#runNightDomainPasses:519-535` |
| Executed | `advanceProcessingNight` ages each batch, marks `spoiled`, writes down lots | `engine/value-added-processing.ts:1196-1305` |
| Effective | Past 60-day life, `SHELF_LIFE_SPOILAGE_SHARE = 0.6` haircut; `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` | `:294`, `:1206-1208`, `:1256-1265`, `:634-640` |
| Observable | Spoiled/pending alerts, status `spoilageSharePct`, expiry/cure deadline notices | `observe-alerts.ts:2229-2301`; `value-added-processing.ts:1279-1303` |
| Settled | One cash-neutral `losses`/`inventory` write-down; disposal posts write-off + `LOT_DISPOSAL_COST_CENTS` once-keyed | `:1225-1252`; `:1326-1355` |
| Repeatable | Already-spoiled batch never written down twice; inactive batches pruned; high-water id retained | `:1206-1208,1271-1277`; `:721-731` |

## Complete trace

- **Public tool / action & schema:** read `get_value_added_status` (phase `'*'`); disposal `dispose_expired_finished_good` accepts `lotId`/`lot_id` (`VALUE_ADDED_HANDLER_ARG_KEYS:241`). Spoilage itself has no direct tool — it is a Night engine pass.
- **Registration & availability:** disposal entry in `valueAddedToolEntries:306-325`, domain `markets`, phase `M/A/E`; routes graded lots to `disposeExpiredGradedLot` and processed lots to `disposeExpiredFinishedGood`.
- **Handler:** disposal handler resolves lot id and calls the engine disposal (`:316-319`); no caller money argument.
- **Engine mutation:** `advanceProcessingNight(state, clock)` (`:1196-1305`) computes `now = yearIndex*365 + day`; `expiryOrdinal = producedYearIndex*365 + producedDay + shelfLifeDays`; expired = active, unspoiled batches with `now >= expiryOrdinal` (`:1203-1208`); `writeDownCents` sums `valueCents - round(valueCents*(1-0.6))` over spoiled output lots (`:1225-1232`); posts one balanced `losses` debit / `inventory` credit (`:1233-1252`); maps spoiled lots to `round(valueCents*0.4)` (`:1256-1265`) and stamps `spoiled: true` on their batches (`:1271-1277`). Deadline notices (≤7 days) and expiry notices are id-keyed via `recordNightNotice` (`:1279-1303`), which mirrors deadlines onto the wall (`:348-...`).
- **Scheduler / Night caller:** `runNightDomainPasses` calls `advanceProcessingNight(next, clock)` at `labor-system.ts:533`, in the fixed night pass sequence (before flower/postharvest passes); runs on all farms.
- **Persisted state & invariants:** `ProcessingBatchState.spoiled`, `outputLotId`, `shelfLifeDays`, `producedYearIndex/Day` (`:577-596`); `assertValueAddedState` validates `shelfLifeDays >= 1`, boolean `spoiled`, produced day 1..365, unique ids (`invariants-extra.ts:981-1008`); reductions keep lot values non-negative (invariant at `invariants.ts`).
- **Observation / alert:** `valueAddedAlerts` emits `value_added:spoilage` and `value_added:pending_expiry:<batch>` alerts with `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7`, deadlines and enabling tools `get_value_added_status`/`sell_direct` (`observe-alerts.ts:2226,2241-2299`); `get_value_added_status` publishes `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct = 60` for expired lots (`registry/value-added-processing.ts:190-208,254-279`).
- **Ledger / NAV settlement:** the 60% write-down reduces `inventory` NAV and books `losses` once (`:1225-1252`); `disposeExpiredFinishedGood` posts `losses` debit / `inventory` credit / `cash` credit for the disposal fee with once key `value-added-expired-disposal:${lotId}` (`:1326-1355`), removes the lot and batch and frees capacity (`:1356-1375`).
- **Exact source symbol:** `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `#SHELF_LIFE_SPOILAGE_SHARE`, `#disposeExpiredFinishedGood`, `#recordNightNotice`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.

## Notes

- CF5 confirmed resolved: the write-down is a single cash-neutral entry, not per-night compounding; already-spoiled batches are excluded (`:1206-1208`).
- A fully sold lot drops out of `activeProcessingBatches` and its batch record is pruned from `state.extendedSystems.valueAdded.batches` on the next Night (`:721-731`, `:1271-1277`), while `batchSequence` retains the high-water mark (`:673`, `:1055-1059`).
- No finding in this stage.
