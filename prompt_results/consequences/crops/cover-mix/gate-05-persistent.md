# Gate 5 — Persistent (`cover_mix`)

Verdict: **Pass with caveats** [source-verified]. The unterminated stand, weed seedbank, residue, soil N and service-credit watermark all persist across the day-365 boundary; nothing silently resets them. The caveat is that no named year-boundary marker records the carry.

## Trace tuple

- **Public tool/action and schema**: `terminate_crop`, `terminate_intercrop`, `plant_field` (blocked by the standing cover), `graze_cover_crop`.
- **Registration/availability predicate**: as Gate 1.
- **Handler**: agronomy stand advance [`agronomy.ts` 2057-2089]; `applyCoverTermination`.
- **Engine mutation**: `cropStand`, `forageKgHa`, `weedSeedbank`, `residueKgHa`, soil N, `serviceCreditPostedYearIndex`, `fieldHistory`.
- **Scheduler/Night caller**: `runTick` → agronomy every phase; clock rollover `advancePhase` increments `yearIndex` at day 365→1 [`src/farmbench/engine/clock.ts` 100-130].
- **Persisted state**: the same field record survives the rollover; `FarmState` is snapshotted with these fields.
- **Observation/alert**: `coverMixStageForStand` reports `winter_dormancy` (day ≥320 or ≤45) then `spring_regrowth` (46-109) [`phenology.ts` 613-624]; `coverMix` field view; `intercropAlerts`.
- **Recovery action**: terminate/re-seed in the new year.
- **Buyer/disposal gate**: none.
- **Ledger/NAV settlement**: no posting at rollover; the stand is not revalued as cash.
- **Exact source symbols**: `advanceStandDayWithClimate`, `coverMixStageForStand`, `UNHARVESTED_HISTORY_MARKERS`, `hasUnharvestedHistoryMarker`, `mergePriorCropHistoriesToField`.
- **Evidence class**: source-verified for the rollover mechanics; 730-day behaviour not executed.

## Proof of persistence

- No code path clears a `cover_mix` `cropStand` at year rollover: the clock only increments `yearIndex`, and the agronomy pass keeps advancing the stand. The stand also blocks the next `plant_field` because the planting handler refuses a field with a non-failed stand [source-verified: `src/farmbench/tools/registry-work-order-planting.ts` 841-855].
- `weedSeedbank` is a plain persisted field, advanced every phase, with no year-boundary reset [source-verified: `agronomy.ts` 1481-1492].
- `residueKgHa` (line 82), `weedSeedbank` (109) and `serviceCreditPostedYearIndex` (130) are persisted field fields [source-verified: `src/farmbench/engine/state/field-state.ts`].
- `fieldHistory` is bounded to the last four seasons, so a cover record persists for up to four years [`field-history.ts` 44-45].

## Caveats / failures

- **F-08 (Medium): no named unterminated-cover marker.** `UNHARVESTED_HISTORY_MARKERS` publishes only `pumpkin` and `dry_bean` [`field-history.ts` 689-693], and `hasUnharvestedHistoryMarker` feeds only `unharvestedCarryoverFitnessFactor` for those crops. A standing cover is represented only by the stand itself; carry-over, field-history and the year-boundary readouts carry no cover marker or notice.
- Winterkill is a real failing outcome, not a persistence bug: `cover_mix` hardiness is −8 °C [`src/farmbench/engine/weather.ts` 72], and a failed stand persists as `stage: 'failed'` with zero biomass, which still allows termination and replanting.
