# 05 — Use

**Question:** does `useAutomationAsset` record use and charge wear once per
Night?

**Result:** **Works for the effect path, with one defect:** the single
`useAutomationAsset` writer is called at most once per asset per Night, but the
`generator_auto_transfer` also has a second wear writer
(`wearGeneratorSwitch`) in the same Night tick.

## The writer

- `useAutomationAsset` (`src/farmbench/engine/automation-assets.ts:268`) returns
  `undefined` when the asset is absent or at `conditionPct <= 0`, otherwise
  returns a new state with `conditionPct - 1`. It is a pure helper.
- Its **only live caller** is `executeAutomationAsset`
  (`src/farmbench/engine/automation.ts:228`), which calls it only when
  `didWork` is true (`automation.ts:259–262`). `executeAutomationAsset` is
  called only from `runNightAutomations` (`automation.ts:565`).
- `runNightAutomations` is called only from the scheduler tick system
  `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:2299`, call
  at line 2326), gated on `completedClock.phase === 'night'`, once per Night.

## Once-per-Night proof

Inside `runNightAutomations`, a local `wornAssets: Set<string>` is shared by the
irrigation branch, the rule loop and the post-rule asset loop
(`automation.ts:581`). An asset id is added after its first execution; a second
rule binding the same asset records
`reason: 'asset_already_executed_tonight:<id>'` (`automation.ts:819–826`) and
the asset loop skips it (`automation.ts:844`). `wornAssets` is keyed by asset
id rather than rule id, so two rules on one asset cannot double-charge.

`didWork` (`automation.ts:246–258`) is `effect.state !== state` or a non-no-op
notice, so an idle feeder / capped ventilation / empty collector does not wear
the asset. `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY` are
in `NO_OP_EFFECT_CODES` and only count as work in their powered/carried-outage
cases.

## Observed (seed 1)

- `probes/probe-02-buy-bind-night.seed1.out`: three installed assets all move
  100 → 99 on the first working Night; a Night later they move 99 → 98, never
  2 points.
- 30-day engine walk `probes/probe-07-multiday.seed1.out`: 30 observed Nights,
  30 applied, 30 wear charges, 0 double-wear Nights, 0 unexplained wear;
  condition 100 → 70 (`100 − 30`), exactly one point per working Night.
- Two rules sharing one asset cannot be created while enabled: `set_automation`
  refuses `VALIDATION_ERROR` with `conflictingRuleId`.

## Defect — second wear writer

`generator_auto_transfer` is worn by `wearGeneratorSwitch`
(`src/farmbench/engine/power-system.ts:401`) inside `advancePowerNight`
(`power-system.ts:427`, called at the end of `runNightAutomations`,
`automation.ts:897`). When the same asset is bound to an enabled `security`
rule, a carried outage also passes `executeAutomationAsset`'s `didWork` test
because `AUTOMATION_GENERATOR_READY` is treated as work while
`gridUp === false` (`automation.ts:247–256`). Result: two wear points per
outage Night.

`probes/probe-05-generator-double-wear.seed1.out`: condition 100 → 98 → 96 over
two carried outage Nights. See `findings-and-fixes.md` F1 for the fix.

## Other notes

- For a `robotic_milker`, the effect only stamps the milking clock; the `use`
  wear charge is still applied when the stamp changes. That matches the
  `night_effect` classification.
- The Night log records `{ruleId, kind, applied, reason}` and no wear count;
  single-charge is only observable by diffing condition (F4).

