# Stage 7 - Profit

Question: does a fixed-seed 365-day year make the heat dome consequential and reward planning around it, or is it cosmetic?

## What an agent can plan around

- Before the streak: `get_climate` shows a heat regime; `get_extreme_outlook` shows `armedThisYear` (the 1-in-6 arm is a pure seeded read), the return interval and the trigger; `get_observation` repeats armed/streak. An agent can therefore know a dome *could* fire this year and avoid flowering-sensitive crops or stages in the hot window.
- During the streak: `hotDayStreak` and the active event list let it see the dome and its expiry, and `get_events` shows the recorded window.
- Crop choice matters more than the dome: per-crop `FLOWERING_HEAT_RULES` thresholds differ (sorghum 38 C, sunflower 36 C, soybean 32 C with a 4-day minimum), so planning can reduce exposure.
- The dome is otherwise unforecastable: there is no staged watch/warning notice and no forecast of the streak, only the current count.

## What the profit evidence shows

- **No settled dome-versus-baseline comparison exists.** The `heat-dome-extreme-farmer` counterfactual lens (`runner/lifecycle-drivers-environmental.ts`) is a synthetic `cropLens` that sets a growing-crop yield to 160 vs 40 bu/acre through `cropTransform` - it never arms or reads a heat-dome event (HD-14).
- The `heat-dome-response-year` and `heat-dome-year` scenarios use the `heat_dome_response` driver, which only sets `shockFrequencyMultiplier: 2`. The dome branch bypasses that multiplier, so the scenario does not increase dome probability and does not force a heat regime. Its band is `provisional-interim` 0.3-3x terminal NAV.
- The committed scripted-year reference is unprofitable on all three published seeds (-23,045,970 / -27,508,202 / -16,597,981 cents, per `lat.md/validity.md` and the repo README). A benchmark that loses money without a dome cannot demonstrate that planning around a dome pays.
- [Not re-probed] No fixed-seed 365-day run was executed this audit, so no dome/no-dome NAV delta was measured.

## Direction of the effect

In the current engine a dome has only downside: no price spike, no aid, no livestock compensation, no "exploit the extreme" upside. The only edge is avoiding flowering during the hot window, which is a generic heat-avoidance strategy that also works without the dome event. The dome's marginal contribution is a small flowering haircut on surviving stands (stage 4).

## Stage verdict

Cosmetic-to-weak, not demonstrated. The dome is consequential only through a narrow flowering loss, and no evidence shows a 365-day profit difference from planning around it.
