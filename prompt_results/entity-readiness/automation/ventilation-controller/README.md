# Ventilation controller (`ventilation_controller`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-04-ventilation-controller.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

- Plumbing is complete: 1,800,000c capital, 120,000c/yr, 4 kW, 0.75 h saved, 0.25 h hands, 40-head minimum, rule `frost_heater` (`AUTOMATION_ASSET_PROFILES.ventilation_controller`); purchase gates, Night binding, power, wear/service and observation are shared with the audited automation framework.
- The effect is a persisted but flat +0.5 health/night to non-range herds (`autoVentilation`). It does not read temperature, humidity or stocking density, and it does not change the heat-intake factor. So the advertised "ventilation matched to density" mechanic is only a small health top-up.
- Economic result: **not established.**

Stage docs: [01](stage-01-purchase-scale.md) · [02](stage-02-rule-binding.md) · [03](stage-03-night-execution.md) · [04](stage-04-effect.md) · [05](stage-05-condition-service.md) · [06](stage-06-power.md) · [07](stage-07-enterprise.md) · [08](stage-08-observation.md) · [09](stage-09-nav-repeatability.md) · [10](stage-10-failure-modes.md) · [11](stage-11-profit.md)

Findings: 5 (0 Critical, 0 High, 1 Medium, 4 Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Enhancement pass

Re-verified against the current tree (no runtime probe; runtime not re-probed). Counts: 3 confirmed, 0 corrected, 0 invalidated, 2 new (both Low: NEW-01 condition wear without effect, NEW-02 advisory notice lacks a structured enabling tool). VN-F01's fix is now concrete: the persisted `ventilationAirflowHours` -> `heatFactorForHerd` seam already exists and is consumed, so the controller can drive it instead of only adding health. Stage 8's "next tool" claim for the advisory notice was wrong and is corrected; stage 9's resale row was stale (sell_automation exists) and stage 10 now lists the duplicate-purchase gate. Original verdict kept: **Partially functional**.
