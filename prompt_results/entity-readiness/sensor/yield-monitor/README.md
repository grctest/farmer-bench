# Entity readiness: `yield_monitor` installed sensor

Audit of the single `yield_monitor` row in `SENSOR_CATALOG` as a purchased, field-bound
device whose published accuracy changes per-pass yield observations without leaking hidden
yield truth or minting value.

- Prompt: `prompts/plan-prompt/sensor-04-yield-monitor.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime behaviour **not re-probed** (no dispatcher probe authorised).
- Overall verdict: **Partially functional**
- Technical-support result: acquisition, install/binding, noise reduction and decision reach are
  wired end to end; durability of the two sensor state mirrors is incomplete (expiry and capacity
  are not enforced on `state.sensors` or on the `infoNetwork.sensors` slot count).
- Economic result: **Not verified**. The device costs 42000 cents and reduces strip-trial and
  scouting noise; no fixed-seed economics were run, so payback cannot be asserted.

## Documents

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity-acquisition.md](./stage-01-catalog-identity-acquisition.md) | Catalog identity and acquisition |
| [stage-02-install-binding.md](./stage-02-install-binding.md) | Install and binding |
| [stage-03-honest-observation.md](./stage-03-honest-observation.md) | Honest observation |
| [stage-04-decision-reach.md](./stage-04-decision-reach.md) | Decision reach |
| [stage-05-settlement-recurrence.md](./stage-05-settlement-recurrence.md) | Settlement, recurrence and durability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | What was verified, how, and what could not be |

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**.
Re-verified against current source: 5 findings confirmed (YM-01, YM-02, YM-03, YM-05, YM-06),
1 corrected (YM-04: only the `sensor` alias is certainly rejected; `sensor_id` is normalized),
0 invalidated, 0 new. Counts: confirmed/corrected/invalidated/new = 5/1/0/0. Runtime not re-probed.

## Key source symbols

- `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (yield_monitor at info-sensors.ts:59-70)
- `src/farmbench/engine/info-sensors.ts#createInstalledSensor` (info-sensors.ts:129-153)
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (info-sensors.ts:185-202)
- `src/farmbench/engine/info-sensors.ts#sensorResidualCents` (info-sensors.ts:254-266)
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor` :273, `get_sensors` :412, `run_strip_trial` :829, `get_trial_results` :1024)
- `src/farmbench/engine/strip-trials.ts#trialYearResult` (strip-trials.ts:440-...; plot error at :464)
- `src/farmbench/engine/scoring.ts#sensorCapitalCents` (scoring.ts:234-240)
