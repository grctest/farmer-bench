# Robotic milker (`robotic_milker`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-02-robotic-milker.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Original verdict -> enhanced verdict: Fully functional technically; economic result not established -> Partially functional technically; economic result not established.**

Enhancement pass (source-only): 3 confirmed / 0 corrected / 0 invalidated / 2 new. The stamp-only seam is confirmed, but the rule's `herdId` is never propagated to the effect (an unlinked milker stamps every dairy herd - NEW-01), and the `lastMilkDay` stamp without a milk lot suppresses the bulk-tank spoilage clock (NEW-02).

- The asset is real: 18,000,000c capital, 900,000c/yr maintenance, 6 kW, 4 h/day saved, 1.5 h/day still required, 40-head minimum, dairy-only, `set_milking` rule (`AUTOMATION_ASSET_PROFILES.robotic_milker`).
- Purchase gates, monotonic ids, equipment/cash posting, Night rule binding, power gating, condition/service and observation are shared with the auto feeder (verified there) and apply here.
- The effect is a **stamp-only seam, honestly reported**: `autoMilking` sets `missedMilkings: 0`, `lastMilkDay/Year` and mints no milk lot. The stamp is consequential because missed milkings cut next-day yield 15% each (`missedMilkingFactor`), and milk still requires the gated collect path.
- The prompt's stage-3 premise (that `set_milking` is not a rule kind) is **stale**: it is a member of `AUTOMATION_RULE_KINDS` and reaches the milker through the rule-bound path.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Purchase and scale gate | Fully functional | [stage-01-purchase-scale.md](stage-01-purchase-scale.md) |
| 2 | Rule setup and enabling tools | Fully functional | [stage-02-rule-binding.md](stage-02-rule-binding.md) |
| 3 | Night execution and advisory trap | Fully functional | [stage-03-night-execution.md](stage-03-night-execution.md) |
| 4 | Effect on persisted state | Fully functional (stamp-only, honest) | [stage-04-effect.md](stage-04-effect.md) |
| 5 | Condition decay and service | Fully functional | [stage-05-condition-service.md](stage-05-condition-service.md) |
| 6 | Power and load | Fully functional | [stage-06-power.md](stage-06-power.md) |
| 7 | Interaction with the enterprise | Fully functional | [stage-07-enterprise.md](stage-07-enterprise.md) |
| 8 | Observation and alerts | Fully functional | [stage-08-observation.md](stage-08-observation.md) |
| 9 | NAV, resale, repeatability | Fully functional | [stage-09-nav-repeatability.md](stage-09-nav-repeatability.md) |
| 10 | Failure modes and recovery | Fully functional | [stage-10-failure-modes.md](stage-10-failure-modes.md) |
| 11 | Profit and invariants | Not established (economic) | [stage-11-profit.md](stage-11-profit.md) |

Findings: 5 (0 Critical, 0 High, 1 Medium, 4 Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
