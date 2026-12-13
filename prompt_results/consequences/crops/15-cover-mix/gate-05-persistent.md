# Gate 5 — Persistent

**Verdict: Mostly met; unterminated stand and seedbank persist, but the service watermark has no rollover reader.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Leave the stand un-terminated across the year boundary; `end_day`/phase rollover |
| Handler/caller chain | `advancePhase` (`src/farmbench/engine/clock.ts`) increments `yearIndex`; `agronomy` night ticks continue to apply `advanceWeedSeedbank` to standing cover |
| Engine mutation | `weedSeedbank` is a field field (`src/farmbench/engine/state/field-state.ts`) and is **not** reset by `advancePhase` (clock only changes day/year/phase). `cropStand`, `residueKgHa`, `fieldHistory`, `serviceCreditPostedYearIndex` are likewise not cleared by the clock |
| Persistence proof | An unterminated cover stand remains `field.cropStand` into the next year; `escaped` is true while a stand exists without recent weed control (`src/farmbench/engine/agronomy.ts`), so the seedbank keeps growing at `0.06 − 0.05 = 0.01`/day while standing (clamped at 1) |
| Year-boundary check | No silent reset found in `clock.ts`. `serviceCreditPostedYearIndex` is written but is **not read** by the termination guard; the guard uses `hasHistoryRecordForCropYear(fieldHistory, 'cover_mix', yearIndex)` (`crop-operations.ts#applyCoverTermination`), which is year-keyed and therefore still correct after rollover |
| Exact source symbol | `advancePhase`, `advanceWeedSeedbank`, `hasHistoryRecordForCropYear` |
| Evidence class | source-verified |

## Assessment

- Unterminated stand, residue, weed seedbank, history and lost credit all survive the year boundary; nothing heals them.
- The service-credit watermark field is dead weight: no caller reads it to gate a post. The effective guard is the field-history row, which is bounded to four seasons; a same-year duplicate is safe, but the field is not the stated authority.
- Late termination does not itself raise the seedbank; the rise comes from the generic standing-crop escape, not from seed set (CM-05).
