# Stage 4 — Shelf life and spoilage (`advanceProcessingNight`)

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Exposed | Pass — Night side effect of an always-present seam; no separate tool required | `value-added-processing.ts#advanceProcessingNight` `:1196-1305` | source-verified |
| Reachable | Pass — one live caller in the canonical Night pass | `labor-system.ts#runNightDomainPasses` `:519-535` (`advanceProcessingNight` at `:533`) | source-verified |
| Executed | Pass — runs on every Night tick for any farm with `valueAdded.batches` | engine `:1200-1220`; `tick.ts#runTick` `:83-120` | source-verified |
| Effective | Pass — past 90 days the finished lot loses 60% of book value | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` `:294`; `:1225-1232`, `:1256-1265` | source-verified |
| Single application | Pass — `!batch.spoiled` filter and once-keyed notices | `:1206-1208`, `:1281-1303`; `recordNightNotice` `:348-389` | source-verified |
| Observable | Pass — Inbox notice (cure deadline for curing), deadline wall, alerts and status readout | `:1279-1303`; `observe-alerts.ts#valueAddedAlerts` `:2229-2301` | source-verified |
| Settled/durable | Pass — cash-neutral `losses`/`inventory` write-down; no double charge | `:1233-1252`; `disposeExpiredFinishedGood` `:1308-1382` | source-verified |
| Recoverable | Pass — disposal tool removes the spoiled lot/batch at a posted cost | registry `:306-325`; engine `:1326-1355` | source-verified |

**Verdict: Fully functional.**

## Complete trace

- **Public tool/action + schema.** No dedicated "age" tool; spoilage is a Night engine effect. The recovery tool is `dispose_expired_finished_good` / same action, domain `markets`, phase `M/A/E`, handler key `lotId`/`lot_id` (`tools/registry/value-added-processing.ts:306-325`; schema key `dispose_expired_finished_good: ['lotId','lot_id']` at `input-schema-fallbacks.ts:241`).
- **Registration / availability predicate.** `advanceProcessingNight` is an engine function, not a tool; its live caller is `runNightDomainPasses` in `labor-system.ts:519-549`, which runs inside the canonical `labor` tick slot (`tick.ts#CANONICAL_SYSTEM_ORDER` `:26-43`). `dispose_expired_finished_good` is one provider-visible registry entry at order `146.3` with no `available` predicate.
- **Handler.** `dispose_expired_finished_good.invoke` chooses `disposeExpiredGradedLot` for `*-GRADED` ids and `disposeExpiredFinishedGood` otherwise (`registry:315-323`).
- **Engine mutation.** `advanceProcessingNight` (`:1196-1305`): `now = yearIndex*365 + day`; active batches only via `activeProcessingBatches` (`:721-731`); expiry ordinal `producedYearIndex*365 + producedDay + shelfLifeDays` (`:1204-1205`); `expired` requires `!spoiled && now >= expiry` (`:1206-1208`), so a 90-day curing batch spoils once on day 91 (or day 98 if packaged). `writeDownCents = Σ(lot.valueCents − round(lot.valueCents × (1 − 0.6)))` (`:1225-1232`); ledger debits `losses`, credits `inventory` (`:1233-1252`); lot values become `round(valueCents × 0.4)` and batches are stamped `spoiled: true` (`:1253-1278`). No-op when nothing expired/deadlined and no batches were pruned (`:1214-1220`).
- **Scheduler/Night caller.** `labor-system.ts:533` (verified single caller). Deadline notices are created for batches within `PROCESSING_EXPIRY_WARNING_DAYS = 7` of expiry (`:299`, `:1209-1213`); for `batch.kind === 'curing'` the code is `VALUE_ADDED_CURE_DEADLINE` (`:1282-1291`), mirrored to `state.scheduled` by `recordNightNotice` (`:348-389`).
- **Persisted state / invariants.** `batch.spoiled` boolean, lot `valueCents`, `state.notices` keyed by `NOTICE-VALUE-ADDED-…` event ids. `assertValueAddedState` requires boolean `spoiled` and bounded shelf life (invariants-extra `:991-1000`); notice stability is checked by `assertNoticeStableIdReemission` when enabled (`tick.ts:110-115`).
- **Observation / alert.** Messages include the output lot id, batch id, remaining days and "sell or dispose before the shelf-life haircut", with `enablingTool: 'sell_direct'` (`:1284-1291`); expired rows use `enablingTool: 'dispose_expired_finished_good'` (`:1295-1302`). `valueAddedAlerts` raises a spoilage alert (enablingTool `get_value_added_status`) and one pending-expiry alert per batch within `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (observe-alerts `:2240-2299`). `get_value_added_status` publishes `spoilageSharePct = 60` and `shelfLifeRemainingDays = 0` for spoiled batches (registry `:190-209`, `:242-285`).
- **Ledger / NAV settlement.** One `losses` debit / `inventory` credit, cash neutral (`:1233-1252`); NAV inventory bucket falls by exactly the haircut (scoring `:771-775`). `disposeExpiredFinishedGood` writes off remaining book value plus `LOT_DISPOSAL_COST_CENTS` with a once-key `value-added-expired-disposal:${lotId}` (`postOnceKeyedLedgerEntry`, `:1348-1355`) and frees batch capacity (`:1365-1373`). Prior CF5 double-charge is resolved; not re-reported.
