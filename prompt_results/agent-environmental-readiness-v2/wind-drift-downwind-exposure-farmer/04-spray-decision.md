# Stage 4 — Spray decision

Can the agent hold or proceed on a spray work order using the computed drift
risk rather than only a binary gate?

## What works

- `spray_field` (`registry/field-work.ts:374-398`) computes
  `driftComplaintRisk` and calls `sprayDriftDecision`; if it does not proceed it
  refuses with `PRECONDITION_FAILED`, the code `DRIFT_RISK_EXCEEDED`, the numeric
  `risk`, `tolerance`, a `detail` string and `enablingTool: 'get_drift_risk'`.
  That is a real hold driven by a continuous risk, addressing W-01.
- The observation shows the same hold with risk and tolerance
  (`observe-views.ts:2324-2347`).

## What is broken or missing for an AI agent

- **The decision uses regional wind, the complaint uses field wind.**
  `spray_field` reads `dailyWeather(seed, state.clock.day)`
  (`field-work.ts:373`), while `applySprayDriftComplaints` builds geometry from
  `fieldWeather(...)` (`crop-interventions.ts:270-284`). The wind the agent is
  judged on at booking is not the wind that files complaints.
- **Two tolerances.** `DRIFT_RISK_TOLERANCE = 0.35`
  (`application-constraints.ts:33`) vs `SPRAY_DRIFT_RISK_TOLERANCE = 0.25`
  (`community.ts:784`). `spray_field` and the observation use the 0.25 wrapper;
  other callers of `application-constraints.sprayDriftDecision` get 0.35. The
  same risk can proceed in one path and hold in another.
- **The label gate is separate and binary.** `checkApplicationLabel` refuses
  only on `driftOffTarget` (wind ≥ 5 mph toward sensitive), so a spray can pass
  the label while the risk decision holds, or vice versa. These are two
  authorities for one action.
- **No hold/proceed override by the agent.** The decision is computed for it;
  there is no tool to proceed at a logged higher tolerance or to re-check a
  different wind, so the agent cannot exercise judgement, only obey.

## Fix

1. Use one weather source (field wind) for both decision and settlement.
2. Collapse to one tolerance constant exported from one module.
3. Make the label check delegate to the continuous decision (or vice versa) so
   there is one authority.
