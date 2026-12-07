# Stage 7: Outcome and repeatability

Verify plan variance, mixed-domain invariants, cash/NAV and a second pivot through day 365.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_farm_plan_variance`, observation, season scoring. |
| Schema | reporting. |
| Registration/availability | `registry/farm-plan.ts:64`; scoring pass. |
| Handler | `farmPlanVariance` (`engine/farm-plan.ts`); `scoreFarmRun`. |
| Engine mutation | none at scoring. |
| Scheduler/Night caller | season attempt. |
| Persisted state/invariants | `assertStateInvariants`, `assertFarmPlanState`, `assertLandEnterpriseState`. |
| Observation/alert | variance and NAV readouts. |
| Ledger/NAV | holding/forced bases. |
| Source symbol | `src/farmbench/engine/scoring.ts#scoreFarmRun`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: reporting.
2. Registration: n/a.
3. Availability: n/a.
4. Handler: reads persisted state.
5. Engine mutation: none.
6. Night: costs continue to settle.
7. Invariants: multi-domain validation exists.
8. Observation: bounded readout.
9. Ledger: terminal NAV.
10. Evidence: source-verified.

## Verdict

Technical support: source-complete for mixed-domain scoring. Economic viability: **not established**; a changed plan record is not proof the new enterprise ran or that the year is profitable. No fixed-seed 365-day run was executed.
