# Stage 4: Custom-work parity

Confirm the same hour bound applies before a custom-work settlement and that
completed-work evidence remains required.

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `record_ancillary_income` with `offerId` + `workOrderId`/`machineId` |
| Registration/availability | Phase `M/A/E` |
| Handler | `completedHarvestWorkEvidence` (`finance.ts:178-206`), `NO_WORK_EVIDENCE` (`:160`, `:2512-2522`), hour guard (`:2540-2552`) |
| Engine mutation | Posts custom-work settlement, costs, liability, standing hit |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | Ledger once-key `custom-work:<year>:<day>:<orderId>` (`:2526-2538`) |
| Observation/alert | `NO_WORK_EVIDENCE` names `harvest_field`; `ALREADY_SETTLED` for a repeat |
| Ledger/NAV | Cash/net, fuel/labour/repairs/contractor expense, `custom_work` credit, `losses` liability (`finance.ts:2671-2743`) |
| Source symbol | `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence`, `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` |
| Evidence class | source-verified |

## What works

- Custom work is not payable without a completed, machine-bound harvest order;
  the completion key comes from the work order, so a retry cannot pay twice
  (`finance.ts:2509-2538`).
- Gross income uses `ancillaryIncomeCents`, then phase/season caps, then costs
  and late liability, so only `netCents` reaches cash (`:2553-2648`).
- The same `ownerHourConflict` helper is used as for wages.

## What is broken or missing

- The hour bound is not applied unconditionally: omitting `ownerHours` and
  `offFarmHours` bypasses it for custom work (F04-1). The sibling
  `accept_custom_job` path computes `customJobOwnerHours` unconditionally
  (`lat.md/enterprise-economics.md#Ancillary income`), so the two custom-work
  paths disagree.
- `ownerHoursAvailable` is a flat 12, independent of today's workload (F04-2).

## Fix

See F04-1/F04-2.
