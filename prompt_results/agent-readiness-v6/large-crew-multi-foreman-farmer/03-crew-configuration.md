# 3 Crew configuration — roster, specialty, authority, coaching

Evidence: source-verified.

| Tool/action | Exact source | Live effect (not roster-only) |
|---|---|---|
| `manage_workforce` actions roster/spray_duty/run_round/gaps/spend_limit/specialty/status/certify `tools/registry/workforce.ts:92-286` | `setStandingDuty:300`, `setSprayStandingDuty`, `runDutyRound`, `setSpendLimit:829` (cap `MAX_SPEND_AUTHORITY_CENTS=10_000_000` `workforce.ts:58`), `setWorkerSpecialty:938`, `attemptCertification:964` | Standing duties materialise Night via `advanceStandingDuties:639` inside `advanceDelegationNight:424` (lat `machinery-labor#Worker skill…`); duty hours reserve capacity (`dutyHoursReservedForState:884` → `overheadReserveHoursForState`); specialty skill floors in `WORKER_SPECIALTIES` gate scheduler qualification (lat `scheduler#Scheduling loop`); certify charges seeded exam, pass grants real certificate + skill |
| `train_worker` `labor-training.ts:26` | `TRAINING_COST_CENTS=12500`, `TRAINING_SKILL_GAIN=0.1` (`labour-management.ts:114-120`) | skill seam → scheduler/skill-factor reads |
| `set_autonomy_policy` `labor-performance.ts:69` | `worker-performance.ts#setAutonomyPolicy` (foreman only, 0..1 floor) | gates `verifyTask` foreman path + Night auto-verify (stage 5) |
| `coach_worker`/`warn_worker` `labor-performance.ts:23,51` | bounded score moves; coach requires ≥1 finished task | rolling performance score (`worker-performance.ts`), distinct from reliability |
| `get_worker_performance` `:111` | publishes performance report + `delegationQuality` + `failedReviewWithholdingCents` (CRE-05) + thresholds | observation-only |
| `buy_ppe` `tools/registry/compliance.ts:874` | `labour-compliance.ts#buyPPE:466` | PPE stock → `ppeHazardFactor`, applicator respirator required to bind spray order (description `:879`) |

Skill-weighted work: `workerSkillFactor:1121` consumed at harvest settlement (`crop-completion-harvest.ts:1255`) — assigned-operator skill prices into yield/value, not a label. Caveat CRE-V6-05: one-off `assign_task` chore hours are published (`get_action_capacity choreHoursByOperator`) but only reserved under chore opt-in (`capacity.ts:751-755`); standing-duty hours (this stage) *do* reserve. Roster `gaps` publishes duties/completions/overdue alert ids (`workforce.ts registry:183-200`) — observable.
