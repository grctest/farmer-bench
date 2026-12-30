# Stage 4 — Best and worst use

**Verdict: Partially functional** (over-application penalty and correct-use
effects exist; the out-of-window penalty is misclassified as a harness error;
expired use is a silent no-op with no waste penalty; there is no burn/leaching
consequence).

## Scope

Verify good and bad use produce different outcomes: correct rate/timing/window
improves the intended variable, while over-application, stale or out-of-window
use produces the documented burn, leaching, carryover or waste penalty and is
observable.

## Evidence matrix

| Use case | Mechanic | Outcome | Evidence class |
|---|---|---|---|
| Correct use (fallow / vegetative, 1× rate) | `applySoilAmendment` + `amendmentUptakeFactor` 1.07 + `amendmentWaterFactor` 1.12 | cost 9,800¢/acre; quality multipliers active for 730 days; harvest yield/value up where quality < cap | source-verified |
| Over-application (3rd simultaneous active biochar) | `MAX_ACTIVE_AMENDMENTS_PER_ID = 2`; L270-L283 | penalty `max(1, round(acres × 900))` added to cost; `overApplicationPenaltyCents` stored on the record; `amendmentAlerts` emits a `medium` over-applied event with `enablingTool: apply_soil_amendment` | source-verified |
| Stacking effect | `amendmentUptakeFactor` multiplies all active records, capped at `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` | 2× biochar = 1.1449; 3× clamps at 1.2 | source-verified |
| Out-of-window (flowering / grain_fill / mature) | `AMENDMENT_OUT_OF_WINDOW_STAGES`, `amendmentApplicationInWindow` | refusal code `OUT_OF_WINDOW` → unregistered → dispatcher returns `HARNESS_ERROR` and records a harness fault (B-1) | source-verified |
| Stale / expired | `isActiveAmendment` ordinal window | after expiry the record silently stops contributing (factors return 1); no waste/burn penalty, no notice; record stays in the array (B-5) | source-verified |
| Empty inventory fallback | `consumeAmendmentInventory` else cash path | silent full-cost cash charge with the lot left on the books (B-2) | source-verified |
| Duplicate same day | L253-L263 | `OK` with `costCents: 0` and no new record — neither a second charge nor a specific duplicate rejection (B-9) | source-verified |
| Burn / leaching / carryover | searched `soil-amendments.ts`, `soil.ts`, `agronomy.ts` | no biochar burn, leaching or carryover penalty exists; `nitrateLeachingKgHa` never reads amendments | source-verified |

## Full trace

1. **Good path.** Apply on a field with no `cropStand` (or one in
   `vegetative`/`reproductive`), buy & apply at 1× acreage. The record is active
   for 730 ordinal days; `amendmentUptakeFactor` = 1.07 and
   `amendmentWaterFactor` = 1.12 enter the daily quality computation
   (`agronomy.ts` L1879 and L2048); harvest uses cumulative quality in
   `biologicalYield` and `valueFactor`.
2. **Worst path (allowed but wasteful).** Apply a 3rd biochar while 2 are active
   → `overApplicationPenaltyCents > 0` stored; the result `data` reports both
   `costCents` and `overApplicationPenaltyCents`; `amendmentAlerts` publishes an
   event (`severity: medium`, `enablingTool: apply_soil_amendment`) which
   `observe-views.ts` L7642 adds to the observation tail.
3. **Worst path (refused).** Apply during `flowering`/`grain_fill`/`mature` →
   engine returns `OUT_OF_WINDOW`; the dispatcher rejects it as an unregistered
   result code (`HARNESS_ERROR`), which is not a recoverable domain refusal and
   can fail an otherwise clean attempt (B-1).
4. **Worst path (silent).** An expired record just stops counting; the agent is
   not told "no longer contributing" (there is an expiry alert only in the last
   30 days of the active window, `AMENDMENT_EXPIRY_ALERT_DAYS = 30`).
5. **Observation.** The field `amendmentProfile` exposes active/remaining days,
   caps, factor totals; `amendmentAlerts` exposes expiring/over-applied state.

## Gate result

- **Good use changes the intended variable**: yes (quality → yield/value).
- **Over-application is penalised and observable**: yes.
- **Out-of-window is refused, but not as a specific recoverable code**: fails
  the gate (B-1).
- **Stale use is observable**: partial — pre-expiry alert only; expiry itself is
  silent (B-5).
- **No documented burn/leaching penalty exists**: the applicable worst case is
  the published waste penalty plus the unrecoverable window refusal.
