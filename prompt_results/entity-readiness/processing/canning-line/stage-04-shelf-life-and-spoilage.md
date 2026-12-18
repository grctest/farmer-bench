# Stage 4 — Shelf life and spoilage

Verdict: **Partial** — the Night mechanic is present, single-shot and cash-neutral, but a 365-day shelf life cannot expire inside the 365-day benchmark horizon (Medium F-05). All current claims **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | Expiry and pending-spoilage are disclosed by status, alerts and Night notices | source-verified | `registry/value-added-processing.ts:190-209`, `:242-300`; `observe-alerts.ts#valueAddedAlerts :2229-2301` |
| Reachable (system) | `advanceProcessingNight` called from the shared Night domain passes on hired-crew and owner-only farms | source-verified | `engine/labor-system.ts#runNightDomainPasses :519-536`, `#createLaborSystem :568`, `:1174` |
| Executed | Ages only active batches; one haircut once per batch; one id-keyed notice per batch | source-verified | `value-added-processing.ts#advanceProcessingNight :1196-1305` |
| Effective | Past 365 days applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` to lot value and sets `batch.spoiled = true` | source-verified | `advanceProcessingNight :1202-1208`, `:1221-1232`, `:1253-1277`; constant `:294` |
| Settled | Cash-neutral `losses` debit / `inventory` credit for exactly the write-down | source-verified | `advanceProcessingNight :1225-1252` |
| Observable | `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` drives pending alerts; Night notices mirror due year/day onto the deadline wall | source-verified | `observe-alerts.ts:2226`, `:2241-2249`; `value-added-processing.ts#recordNightNotice :348-389`, `:1279-1303` |
| Recoverable | `dispose_expired_finished_good` removes the lot and batch at a posted disposal cost, once-keyed | source-verified | `value-added-processing.ts#disposeExpiredFinishedGood :1308-1382`; `registry/value-added-processing.ts:306-324` |
| Horizon reachability | **Impossible in one 365-day run**: earliest expiry ordinal is 366 (day 1 of year 1); latest horizon `now` is 365 | source-verified (arithmetic) | `PROCESSING_LINES.canning.shelfLifeDays :90`; `advanceProcessingNight :1202-1205`; `clock.ts#initialClock :77` |

## Complete trace

- **Public tool/action and exact schema.** No tool advances shelf life; it is a Night system. The related consumer tools are `get_value_added_status` (phase `*`, read-only) and `sell_direct`/`sell_product` (phase M/A/E) plus `dispose_expired_finished_good` (markets, M/A/E).
- **Registration / availability predicate.** `dispose_expired_finished_good` is a single entry at order 146.3 (`registry/value-added-processing.ts:306-312`), admitted and phase-gated as in stage 1. Night is a fixed phase slot in `engine/tick.ts#CANONICAL_SYSTEM_ORDER :26-43`, with the `labor` system at index 9.
- **Handler.** `advanceProcessingNight(state, clock)` (`value-added-processing.ts:1196-1305`) computes `now = yearIndex*365 + day`, filters retained (positive-quantity-output) batches, and separates `expired` (`now >= producedOrdinal + shelfLifeDays`) from `deadlineBatches` (`0 ≤ daysToExpiry ≤ 7`). It posts no ledger and returns unchanged state when none qualify (`:1214-1220`).
- **Engine mutation.** Spoiled output lots get `valueCents = round(valueCents × (1 − 0.6))` (`:1256-1265`); matching batches get `spoiled: true` (`:1271-1275`); `recordNightNotice` writes one `NOTICE-VALUE-ADDED-EXPIRED-<batch.id>` receipt and one per-batch `EXPIRY-DEADLINE`/`CURE-DEADLINE` row, mirroring `dueYearIndex`/`dueDay` into `state.scheduled` (`:1279-1303`, `:348-389`).
- **Scheduler/Night caller.** `engine/labor-system.ts#runNightDomainPasses :533` calls `advanceProcessingNight(next, clock)` between reproduction and the flower enterprise pass; `createLaborSystem` runs those passes at Night (`:568`, `:628`, `:1174`). `engine/tick.ts#runTick :102-118` runs the systems then `assertSummaryInvariants` and, by default, `assertStateInvariants`.
- **Persisted state and invariants.** `batch.spoiled`, lot `valueCents`, `notices`, `scheduled`; `assertValueAddedState` requires boolean `spoiled` and valid produced day/shelf life (`invariants-extra.ts:981-1008`); the ledger cash/asset parity is checked by the hub (`invariants.ts`, finance sweep).
- **Observation/alert.** `valueAddedAlerts` emits `value_added:spoilage` (enabling tool `get_value_added_status`) and one `value_added:pending_expiry:<batch.id>` row per batch inside 7 days (enabling tool `sell_direct`, severity high at ≤2 days); `valueAddedObservation` publishes age/days-to-expiry/output value (`observe-alerts.ts:2304-2400`). Night notices reach the deadline wall through `recordNightNotice` and `scheduledDeadline` (`lat.md/tools.md#Observations`, `observe-alerts.ts#scheduledDeadline`).
- **Ledger/NAV settlement.** One cash-neutral write-down: `losses` debit and `inventory` credit of the haircut total (`advanceProcessingNight :1233-1252`). `computeNav` reads the reduced inventory value once (`scoring.ts:771-803`). Disposal posts `losses` debit (write-off + `LOT_DISPOSAL_COST_CENTS`) against `inventory` and `cash` credits under once-key `value-added-expired-disposal:<lotId>` (`disposeExpiredFinishedGood :1326-1355`).

## Horizon arithmetic (source-verified, not runtime-probed)

- Opening clock is `{yearIndex: 0, day: 1}` (`engine/clock.ts:77`), so a 365-day run's largest `now = 0*365 + 365 = 365`.
- A canning batch produced on day `d ∈ [1,365]` of year 0 has `producedOrdinal = d` and `expiryOrdinal = d + 365 ∈ [366, 730]` (`advanceProcessingNight :1204-1205`).
- Therefore `now >= expiryOrdinal` is **false for every batch inside the first season**; the earliest expiry is day 1 of year 1. A packaged batch (372-day life) is later still (`:1074-1075`).
- Consequence: spoilage, the write-down and the disposal path are implemented but only reachable after a second-season continuation, not within the 365-day horizon used for this audit. This is an impossibility proof from source arithmetic, not a runtime result.

## Resulting finding

- **F-05 (Medium)** within-horizon spoilage unreachable for `canning`; exact fix and regression scenarios in `findings-and-fixes.md`.

## Limits

- No 365-day run was executed; a fixed-seed dispatcher probe was not authorized.
- The historical note "spoilage posts one cash-neutral ledger entry" is **historical**; current source re-verification is in `findings-and-fixes.md#Resolved since prior audit`.
