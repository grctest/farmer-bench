# Farm owner verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: `standard` (canonical)
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no harness, tests, model provider or lat CLI run).

## Verified (source-verified)
- `ORG_OWNER_ID = 'W-owner'`, `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5`, owner
  node role `owner`, owner cannot be assigned as a report or hired/promoted.
- Owner is not a `WorkerState`; the canonical opening has no owner worker and only a `wellbeing`
  seam.
- Owner labour is unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`; owner pay zeroed at Night).
- Owner certification exemption is a real branch; hired spray certs still enforced.
- Owner hours tracked through wellbeing; 12 h cap enforced at work-order activation and some
  direct actions; fatigue multiplier scales owner capacity; `slipForOperator` reads wellbeing.
- Span enforcement returns `SPAN_EXCEEDED`; foreman review requires `set_autonomy_policy`.

## Not verified / could not establish
- A full fixed-seed 365-day owner-only run reaching terminal state (not re-probed).
- Exact prior-audit OWN-01..OWN-06 contents; this pass used its own current-evidence numbering.

## Commands / queries used
- `rg "W-owner"` (later `grep` tool with `include: *.ts`)
- `rg "role: 'owner'|id: 'W-owner'|id: ORG_OWNER_ID"`
- `rg "ownerHoursAfterBinding|ownerHoursCap|ownerHoursForState|OWNER_OPERATOR_BANDS"`
- `rg "hire_worker|promote_worker|pay_payroll|set_autonomy_policy|..."` over `tools/registry`
- Direct reads: `engine/labor.ts`, `engine/delegation.ts`, `engine/labor-system.ts`,
  `engine/task-assignments.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/index.ts`
  (qualification region), `engine/worker-performance.ts`, `engine/crew-morale.ts`,
  `engine/scenario.ts` (opening), `tools/registry/labor.ts`, `tools/registry/labor-payroll.ts`,
  `tools/registry/delegation.ts`.

## Evidence-class summary
- source-verified: all material claims above.
- committed-artifact: none used.
- runtime-probed: none.
- historical: OWN-05 only (verification gap; invalidated in the enhancement pass).

## Enhancement pass

- **Re-verified (source-verified):**
  - OWN-01: opening state has no owner worker (`engine/scenario.ts:762-811`); owner hours are written
    only by `advanceOwnerWellbeingTick` (`engine/labor-system.ts:348-408`) while
    `recordOperatorHoursWorked` skips `W-owner` (`engine/labor.ts:549-580`); owner branch at
    `labor-system.ts:667-679`; `delegateWorkOrder` searches only `labour.workers`
    (`engine/delegation.ts:690-693`).
  - OWN-02: flat `HOURS_PER_ORDER_PHASE_TICK * (ownerOrders + 1)` projection
    (`engine/scheduler/capacity.ts:543-555`; `engine/labor.ts:481`) consumed at
    `tools/registry-work-order-activation.ts:297-309`.
  - OWN-03: `ownerCapacityMultiplier` absent; `OwnerWorkOutcome` at `engine/labor.ts:600-603`;
    `rollInjury` `labor-system.ts:212`, `rollWorkerIllness` `:283`, `runNightDomainPasses` `:487`
    are not exported.
  - OWN-04: overtime band read at `capacity.ts:536-538` but owner pay zeroed
    (`labor-system.ts:667-679`) and `ownerWorkOutcome` returns cost 0 (`labor.ts:614-622`).
- **Invalidated:** OWN-05 - `record_ancillary_income` exists (`tools/registry/finance.ts:2383`,
  wage-only branch `:2392-2400`, `:2540-2553`) with `engine/ancillary-income.ts` helpers
  (`offFarmWageCents:97-104`, `ancillaryIncomeCents:54-68`) and a scripted caller
  (`runner/scripted.ts:709`). The original pass only traced the owner pay branch.
- **Corrected:** none in `findings-and-fixes.md`; finding-ID cross-references in the stage
  documents were realigned to the current OWN-01..OWN-05 numbering.
- **Could not re-verify:** runtime behaviour of any finding (no probe authorized), owner-only
  365-day terminal state, and the economic result.
- **Queries used:** `grep` for `W-owner|ORG_OWNER_ID`,
  `ownerHoursForState|ownerHoursAfterBinding|OWNER_OPERATOR_BANDS|ownerWorkOutcome|OwnerWorkOutcome|ownerCapacityMultiplier|fatigueCapacityMultiplier`,
  `HOURS_PER_ORDER_PHASE_TICK|OWNER_LABOR_COST_CENTS_PER_HOUR`,
  `off.?farm|offfarm|nonfarm`, `WorkerWorkOutcome|function rollInjury|function rollWorkerIllness|function runNightDomainPasses`;
  direct reads of `engine/labor.ts`, `engine/labor-system.ts`, `engine/scheduler/capacity.ts`,
  `engine/scheduler/index.ts`, `engine/delegation.ts`, `engine/scenario.ts`,
  `tools/registry-work-order-activation.ts`, `tools/registry/finance.ts`,
  `engine/ancillary-income.ts`.
- **Evidence-class summary:** source-verified for all re-checks; committed-artifact none;
  runtime-probed none; historical only the original OWN-05 gap (now invalidated).
