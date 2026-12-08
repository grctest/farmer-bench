# Owned-sensor-noise farmer

Lens: buying a sensor tightens live noise and the advice that depends on it, and the capital is scored.

## Overall verdict

**Partially functional.** `buy_sensor` is a real cash debit that marks the sensor owned in both the info and sensing state, `sensorNoiseMultiplier` tightens weather/price advice and scouting, `sensorIrrigationAdvice` consumes the owned sensor in `schedule_irrigation`, and `sensorCapitalCents` buckets the residual into NAV. Two seams are broken: the drift/recalibration loop is inert for purchased sensors because the published catalog multiplier always wins over the stored accuracy, and the notice it emits points at `recalibrate_sensor`, which is not a registered tool. Sensor-tightened forecasts also do not reach the work-order gates. Evidence is source-verified only; the fixed-seed A/B was not re-probed.

- Technical result: purchase, ownership, noise tightening on live reads, irrigation advice, and NAV bucketing all work. Drift recovery and forecast-to-decision propagation do not.
- Economic result: the capital is scored, not lost, and the purchase improves advice on live reads. Not re-probed at runtime.

### Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**. All five original findings re-derived from current source (3 confirmed, 2 corrected in scope/detail, 0 invalidated) and one new Medium finding: the drift notice fires every Night and floods the bounded notice list. F1's claim that `recalibrate_equipment` is registered is wrong - the registered tool is `calibrate_equipment`; F2's proposed accuracy formula would regress existing advice and needs anchoring to the catalog baseline. See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary) and [verification.md](./verification.md#enhancement-pass).

## Stage index

1. [Orientation](./stage-1-orientation.md)
2. [Purchase](./stage-2-purchase.md)
3. [Ownership state](./stage-3-ownership-state.md)
4. [Noise tightening](./stage-4-noise-tightening.md)
5. [Advice fidelity](./stage-5-advice-fidelity.md)
6. [Forecast confidence](./stage-6-forecast-confidence.md)
7. [NAV scoring](./stage-7-nav-scoring.md)
8. [Evidence and settlement](./stage-8-evidence-and-settlement.md)

Plus [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
