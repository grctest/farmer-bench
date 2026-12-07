# Verification - worker heat safety

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed** (no dispatcher probe; `bun test`, the check chain, model providers and the lat CLI are out of bounds per the brief). Conclusions are from source reads and arithmetic on source constants.

## What was verified

- Hazard maths is live: `heatInjuryFactor` (`src/farmbench/engine/safety-system.ts:73-76`), `ergonomicInjuryRate` (`:24-39`), `safetyIncidentRate` (`:7-18`).
- The Night roll consumes it: `rollInjury` (`src/farmbench/engine/labor-system.ts:212-276`), heat factor from `weatherForStateRead` (`:789-798`), comp-claim posting (`:986-1033`).
- The cert gate and incident posting: `evaluateWorkSafety` (`src/farmbench/engine/safety.ts:71-116`), `recordSafetyIncident` (`:164-228`), callers (`src/farmbench/tools/registry-work-order-activation.ts:364-399,559`, `src/farmbench/engine/scheduler/index.ts:293,384`, `src/farmbench/engine/bin-entry.ts:219-224`).
- PPE authority: `PPE_PROFILES` and `ppeHazardFactor` (`src/farmbench/engine/labour-compliance.ts:132-235`), `buy_ppe` (`src/farmbench/tools/registry/compliance.ts:894-923`).
- Credentials are earned: hire-time rejection (`src/farmbench/tools/registry/labor.ts:497-513`), exam path (`src/farmbench/engine/labour-management.ts:496-526`).
- Status surface: `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1444-1501`).
- Prompt-listed symbols exist: `MAX_SPEND_AUTHORITY_CENTS` (`src/farmbench/engine/workforce.ts:58`), `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`src/farmbench/engine/delegation.ts:41`).

## What was not verified

- No runtime outcome: the fixed-seed hot-week incident, cash and owner-workload deltas are not re-probed. Source arithmetic says a hot week almost never produces an incident (~0.006-0.02 expected) and the owner has no heat path, so an owner-workload delta is not merely unprobed but structurally absent.
- The prompt's matching audit at `prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/findings-and-fixes.md` did not exist before this run (the parent had no worker-heat-safety directory), so the note is a **stale reference** [Low] and its "resolved" claims could not be checked against the missing document.

## Queries used

```
rg -n "heatInjuryFactor|safetyIncidentRate|ergonomicInjuryRate|workerStrainExposure|get_safety_status|evaluateWorkSafety|recordSafetyIncident" src/farmbench
rg -n "certifications" src/farmbench/tools/registry src/farmbench/engine
rg -n "cdlGateForHaul" src/farmbench
rg -n "MAX_SPEND_AUTHORITY_CENTS|FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE" src/farmbench
```

Scoped to `src/farmbench` with include filters. Some `lat.md` lines are very long and overflow the JSON record limit, so those docs were read in full with the read tool.

## Evidence summary

| Stage | Gate outcome | Class |
| --- | --- | --- |
| 1 Orientation | Exposed, reachable; incident count incomplete; enabling tools partial | source-verified |
| 2 Heat response | Executed and effective on the incident rate, but near-unobservable and bypasses strain | source-verified |
| 3 Strain / mitigation | Executed; cert discount inconsistent; PPE single-item | source-verified |
| 4 Assignment gate | Executed; cert gates real; incident posting real; denial over-charges | source-verified |
| 5 Outcome | Forge rejection works; hot-week delta not verifiable; no owner exposure | source-verified / not verified |

Verdict: **Partially functional**.
