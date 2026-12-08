# Irrigation controller (`irrigation_controller`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-05-irrigation-controller.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged verdict; one new High defect).**

Enhancement pass (source-only): 3 confirmed / 1 corrected / 0 invalidated / 2 new. IR-F01 is confirmed but incomplete: when auto-activation is enabled, the order binds the automation asset id as its machine and the scheduler pauses it as unavailable, so the automatic path cannot deliver water (NEW-01). The tuning effect also ignores the rule's field scope (NEW-02). Economic result still not established.

- Two distinct paths are real: (a) the `irrigation_timer` rule reads soil moisture against `triggerPct ?? 40` and creates an `irrigate_run` work order carrying `mm = amount ?? 6`; (b) the `irrigation_controller` asset tunes tracked pivots by `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` points/night with `AUTOMATION_NO_PIVOT` when none exists. The code explicitly says the tuning is separate from the timer.
- Auto-activation of the order is **opt-in**: it requires `autoActivateIrrigationEnabled(runConfig)` (default false), a controller, power/backup, and a free qualified operator. Otherwise the order is proposed and needs `activate_work_order`. Not advisory-only, but not automatic either.
- Economic result: **not established.**

Stage docs: [01](stage-01-purchase-scale.md) · [02](stage-02-timer-binding.md) · [03](stage-03-night-execution.md) · [04](stage-04-two-effects.md) · [05](stage-05-condition-service.md) · [06](stage-06-power.md) · [07](stage-07-enterprise.md) · [08](stage-08-observation.md) · [09](stage-09-nav-repeatability.md) · [10](stage-10-failure-modes.md) · [11](stage-11-profit.md)

Findings: 6 (0 Critical, 1 High, 1 Medium, 3 Low, 1 note) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
