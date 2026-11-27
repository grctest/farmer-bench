# Fatigue accumulation — overtime-and-fatigue farmer

## Verdict

**Guarded.** Overtime adds fatigue above an 8-hour threshold, night recovery is bounded, and the 90-point fatigue cutoff removes a worker from availability.

## Design intent (lat.md)

- `lat.md/machinery-labor.md#Labor` (`:27-35`) says `[[src/farmbench/engine/labor.ts#fatigueGainForHours]]` is `5*(hours-8)` capped at 100, `[[...#NIGHT_FATIGUE_RECOVERY_POINTS]]` (12) is nightly recovery, and the `90`-point cutoff in `[[...#workerAvailable]]` keeps hands from locking themselves out.
- `lat.md/community-welfare.md#Owner work capacity` (`:81`) describes the analogous whole-day hired-hand fatigue cycle and the single 8-hour threshold per day.
- The prompt §3.1 requires availability gating at the documented threshold.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/labor.ts:104-109` — `fatigueGainForHours(hours) = min(100, 5 * max(0, hours - 8))`, rejecting non-finite/negative inputs with `RangeError`.
- `src/farmbench/engine/labor.ts:141-144` — `NIGHT_FATIGUE_RECOVERY_POINTS = 12`, aliased as `FATIGUE_RECOVERY_PER_NIGHT`.
- `src/farmbench/engine/labor.ts:270-276` — `workerAvailable(worker, hours)` requires `employed`, no `injury`, `fatigue < 90`, and `hours <= shiftHours * 1.5`.
- `src/farmbench/engine/labor.ts:112-132` — `updateWorkerDay` clamps fatigue to 100 and accrues regular pay plus an overtime multiplier only when `overtimeAllowed`.
- **Runtime-probed (pure helpers, synthetic state, no model provider):** 12 worked hours → 20 fatigue points; nightly recovery constant 12; fatigue 90 → `workerAvailable` false; fatigue 89 → true.
- `src/farmbench/engine/labor-system.ts` calls the recovery constant on Night for idle/approved-leave hands (`lat.md/machinery-labor.md:33-35`), so consecutive long days outpace recovery (20 gained vs 12 shed).

## Observed state changes / rejection codes / score effects

- **Runtime-probed:** repeated 12-hour days add 20 fatigue each and shed at most 12 per resting night; at 90+ the hand is unavailable. **Source-verified:** the shift cap `shiftHours × 1.5` further rejects an oversized single assignment.
- **Rejection codes:** `RangeError` from the pure helper on malformed hours; tool-level capacity/availability rejections name the enabling tool (`lat.md/machinery-labor.md:31-35`).
- **Score effect:** an unavailable hand cannot be booked for skilled work; a wrongly attributed fatigue state is bounded by 0..100 in invariants.

## Gap

No functional gap. Note the fatigue threshold is a fixed 8 hours rather than the worker's `shiftHours`: `fatigueGainForHours` always uses 8, so even a 10-hour-shift hand accrues 10 points for a 10-hour day. This is the published design (`lat.md/machinery-labor.md:33`), not a bypass.

## Fix direction (prose only)

None required. Optional: publish current fatigue and turns-until-unavailable in `get_worker_performance`/`get_action_capacity` so an agent can plan rest before hitting 90.
