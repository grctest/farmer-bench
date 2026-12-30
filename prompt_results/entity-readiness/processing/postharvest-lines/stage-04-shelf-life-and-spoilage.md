# Stage 04 — Shelf life and spoilage

## Stage verdict

**Pass.** Every Night, the labour system runs `advancePostharvestNight`, which finds graded lots past their dated shelf life, applies the 60% `SHELF_LIFE_SPOILAGE_SHARE` write-down once, posts a cash-neutral `losses`/`inventory` ledger entry, and marks the lot spoiled. Expired lots are blocked at sale and can be removed by `dispose_expired_finished_good`.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Dated shelf life stamped on mint | `gradedShelfLifeDays: POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (7) plus `gradedAtYearIndex`/`gradedAtDay` at `postharvest.ts:673-679` | source-verified |
| Reachable | Night caller actually runs | `advancePostharvestNight` imported at `src/farmbench/engine/labor-system.ts:57` and called inside `runNightDomainPasses` at `:567`; `runNightDomainPasses` runs on both owner-only and hired-labour night paths (`labor-system.ts:660-680, 1209-1220`) | source-verified |
| Executed | Expiry authority | `gradedLotExpired` at `value-added-processing.ts:451-465` uses `gradedSpoiled || nowDay >= expiryDay`, with `gradedLotExpiryDay` at `:433-449` | source-verified |
| Effective | Value falls visibly | `advancePostharvestNight` writes `valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE)` and carries `gradedSpoiled: true` so a second Night is a no-op (`postharvest.ts:759-812`); `SHELF_LIFE_SPOILAGE_SHARE = 0.6` at `value-added-processing.ts:299` | source-verified |
| Effective | Cannot resell a spoiled lot | `gradedLotSaleGate` returns `EXPIRED_PRODUCT` (`value-added-processing.ts:486-520`); `sellSpotLot` re-checks via `gradedLotSettlementBlock` (`:532-556`, called at `markets.ts:1004`); `disposeExpiredGradedLot` only accepts a graded expired lot (`postharvest.ts:818-880`) | source-verified |
| Effective | Disposal is once-keyed and costs cash | `disposeExpiredGradedLot` posts `losses` debit (book value + `LOT_DISPOSAL_COST_CENTS`), `inventory` credit and `cash` credit through `postOnceKeyedLedgerEntry` keyed `postharvest-expired-disposal:<lotId>` (`postharvest.ts:846-873`) | source-verified |
| Observable | Alerts and status expose age/expiry | `postharvestAlerts` (`observe-alerts.ts:2820-2845`) emits `postharvest:<lot>:shelf_life` with `dispose_expired_finished_good` / `sell_direct`; `get_postharvest_status.gradedLots` exposes `gradeAgeDays`, `shelfLifeDays`, `spoiled` (`crop-animal-expansion.ts:150-179`); `buildObservation.postharvest.gradedLots` mirrors it (`observe-views.ts:8648-8680`) | source-verified |
| Settled / durable | Write-down once, no money mint | Cash is not touched by the write-down; ledger balances `losses` debit against `inventory` credit for the same cents (`postharvest.ts:773-795`); `gradedSpoiled` prevents a second haircut. | source-verified |
| Invariant | Stamps valid; dates survive tick | Graded stamps checked by `assertHistoryAndGradedLots` (`state/invariants-extra.ts:2619-2710`); `runTick` validates invariants after the tick (`tick.ts:128-140`) | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tool | `dispose_expired_finished_good` (`registry/value-added-processing.ts:326-344`) |
| Schema | `lot_id`/`lotId`; selects `disposeExpiredGradedLot` when `isGradedLotId` is true, else the processed-lot disposer |
| Registration / availability | `markets` domain, phase `M/A/E`; no prerequisite |
| Handler | `value-added-processing.ts:333-343` → `disposeExpiredGradedLot` (`postharvest.ts:818`) |
| Engine mutation | `advancePostharvestNight` (`postharvest.ts:759-812`) and disposal (`postharvest.ts:818-880`) |
| Scheduler / Night | `labor-system.ts:567` (every Night, both owner-only and hired-labour paths) |
| Persisted state | `inventory[].valueCents`, `gradedSpoiled`; lot removed on disposal; ledger entries |
| Invariants | `assertHistoryAndGradedLots` (`state/invariants-extra.ts:2619`); `assertStateInvariants` on dispatch/tick |
| Observation / alert | `observe-alerts.ts:2820-2845`; `get_postharvest_status`; `observe-views.ts:8648` |
| Ledger / NAV | Write-down `losses` debit / `inventory` credit; disposal `losses` debit / `inventory` credit + `cash` credit (`postharvest.ts:773-795, 846-873`) |
| Exact symbol | `advancePostharvestNight` (`postharvest.ts:759`), `gradedLotExpired` (`value-added-processing.ts:451`), `SHELF_LIFE_SPOILAGE_SHARE` (`:299`), `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`postharvest.ts:200`), `disposeExpiredGradedLot` (`postharvest.ts:818`) |

## Notes

- The 7-day shelf life is stamped at processing time; the 7-day `POSTHARVEST_PROCESSING_WINDOW_DAYS` constant is unrelated and only prunes `processedKg`.
- The alert boundary uses `ageDays > shelfLife` (`observe-alerts.ts:2835`) whereas the sale/Night gate uses `nowDay >= expiryDay`, i.e. `ageDays >= shelfLife`. The pre-Night observation therefore omits the alert on the expiry day itself, though the Night write-down sets `gradedSpoiled` and the post-tick observation/alert then fires. Recorded as F-07 (Low).

