# Farm owner stages 9–12: duties, capacity gates, observation, economics

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 9 — Owner duties and interactions with farm systems

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner can bind work orders | `operatorQualifiedForOperation` owner branch (`scheduler/index.ts:285-301`) | source-verified |
| Owner hours feed capacity | `capacityResourcesForState` crew = `1 + employed`; fatigue multiplier (`capacity.ts:326-389`) | source-verified |
| Owner hours observation | `ownerHoursForState` surfaced in `observe.ts:3493-3497` | source-verified |
| Activation gate for owner orders | `registry-work-order-activation.ts:273-313` (owner-specific branches) | source-verified |
| Chore/order hours enter wellbeing | `advanceOwnerWellbeingTick` adds `hoursByOperator.get(ORG_OWNER_ID)` (`labor-system.ts:348-408`) | source-verified |

Owner operations reach real engines (crop work orders bind, herd chores and machine setup run
through the same scheduler qualification). Observations report owner hours/budget/cap/overtime
alongside worker availability.

**Verdict: functional.**

## Stage 10 — Capacity and gate rejection

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner cap rejection | activation `> maxHoursPerDay` (`registry-work-order-activation.ts:298-306`) | source-verified |
| Direct-action cap rejections | `manure-storage.ts:45-53`, `perennial-blocks.ts:50-58` | source-verified |
| Owner fatigue disqualifies | `fatigue >= 90` (`scheduler/index.ts:286`) | source-verified |
| Hired unavailability revokes binding | `workerAvailable(worker, lastProgressHours)` (`scheduler/index.ts:312`) | source-verified |
| Over-cap on hired | `workerWithinDailyShiftCap` (`scheduler/index.ts:316-320`) | source-verified |

Unavailable hired workers cannot take assignments, and the owner's daily cap is rejected at activation
with a specific `maxHoursPerDay` payload. The cap projection counts a flat 2 h per bound order
(OWN-02), so a single very long order can be undercounted before binding.

**Verdict: functional** with a projection-accuracy caveat.

## Stage 11 — Observation and recovery

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner hours in observation | `observe.ts:3493-3497` (`ownerHoursBudget`, used, cap, overtime) | source-verified |
| Slip/sleep-debt readouts | `capacitySlipRisk`, `capacity.sleepDebt` (`capacity.ts:125-136,384-387`) | source-verified |
| Span usage | `orgChart`/`delegationView` (`delegation.ts:108-142`) | source-verified |
| Illness/assignment notices | `NOTICE-WORKER_ILLNESS`, delegation codes (`labor-system.ts:844-854`) | source-verified |

Owner hours, workload and span usage are disclosed. Injury/illness notices and assignment
rejections carry specific codes (`OPERATOR_EXHAUSTED`, `SPAN_EXCEEDED`,
`FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`) and enabling tools, so recovery does not
require hidden state.

**Verdict: functional.**

## Stage 12 — Economics, invariants and repeatability

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner labour cost 0 | `ownerLaborCostCents` (`labor.ts:606-611`) | source-verified |
| Owner pay zeroed | `labor-system.ts:667-679` | source-verified |
| Invariants | `assertStateInvariants` (`engine/state/invariants.ts`) called on opening (`scenario.ts:826`) | source-verified |
| Owner overtime band | `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`labor.ts:475-478`) | source-verified |

Technical reconciliation: owner hours are counted for capacity/observations but cost zero, and the
1.5× owner overtime band exists in the constant but is economically inert because owner pay is
always zero (`ownerWorkOutcome` discards any overtime premium). Hired payroll, by contrast, is a
real cash expense settled once. Workload-limit state (`wellbeing`) persists across ticks and the
year boundary as an `extendedSystems` field.

Economic viability: **not established from one seed**. The owner-only farm's labour is free by
design, so "owner profitability" is the farm's profitability, not the owner's wage. Off-farm owner
income (stage 12 / OWN-05) is implemented by `record_ancillary_income`
(`tools/registry/finance.ts:2383`) with the `engine/ancillary-income.ts` helpers; it is capped per
phase and per season and is not part of the owner pay branch. OWN-05 is therefore invalidated.

**Verdict: partially functional.** Technical support is real; the owner overtime band is
declared-but-inert (OWN-04); a fixed-seed 365-day owner-only run was **not re-probed**.
