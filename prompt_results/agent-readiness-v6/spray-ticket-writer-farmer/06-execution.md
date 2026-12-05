# 85 Stage 6 — Execution

Gate: **Partial/Functional core**. Activation→scheduler→completion→Night is live; applicator *skill* does not change spray execution (qualification is binary).

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tools | `activate_work_order`, `verify_field(checkKind=coverage_check/spray_card)`, pause/resume/cancel (`schedulerToolEntries`), `manage_sprayer` | `registry/scheduler.ts`; `registry/sprayer-hygiene.ts` (existence) |
| Qualification | `operatorQualifiedForOperation`: employed, available, daily-cap, `skill>=FIELD_WORK_MIN_SKILL(0.5)`, spray requires `sprayer_applicator`+`wps_handler` certs (satisfies `spray_hand` specialty), not committed to another spray duty | `scheduler/index.ts:283-360` |
| Skill factor | `workerSkillFactor` — **no spray caller**. Only caller found is harvest completion (`crop-completion-harvest.ts:1255`). Spray efficacy uses setup/scout/stock/drift factors, not operator skill | grep-verified; `crop-operations.ts:995-1017` |
| Scheduler | `runScheduler` advances active orders, pauses on trafficability/stop (stage 5), `recordCompletedWorkOrder` on completion, `postWorkOrderCosts` | `scheduler/index.ts:678+,2269,2299` |
| Completion | `applySprayWorkOrder` → `sprayCoverageEfficacy`, residue/damage/seedbank, drift/stop pricing (stages 4-5) | `crop-operations.ts:950-1214` |
| Hygiene gate | changeover blocked at booking unless clean/override; unregistered machine skips check | `registry-work-orders.ts:1777-1791` |
| Night | `communityComplaintsNight` (finance-system caller); `sweepComplianceFilings` stop-breach conversion | stage 5 |
| Invariants | `assertSprayerHygieneState` wired in invariant hub | `state/invariants.ts:146` |

## Trace notes

- Owner (`W-owner`) bypasses cert/skill requirements in `operatorQualifiedForOperation` (returns true modulo injury/fatigue) — by design solo path, but means "qualified operator" evidence differs for owner vs hired applicator. Recorded, not scored as a defect.
- `verify_field` for spray kinds grades the *prior order's* settings/machine/skill via `verificationResourcesForOrder` (completed orders release bindings ⇒ caller fallback operator/machine). Cross-ref 86 verification audit. Zone scoping is validation-only (see 86 stage 4).
- Applicator skill narrative ("skill actually changes spray execution") — **does not**: binary qualification + fatigue only. → T-09 (Medium, expectation gap vs prompt §4).

All source-verified; runtime not re-probed.
