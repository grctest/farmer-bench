# Findings and fixes — owner-injury hired-cover farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F107-01 | High | 2 | The documented coverage bridge is dead. `requiredHiredCoverageShare` computes missing owner hours but has no caller anywhere in `src/`; no handler or night system turns injury/illness into a visible hiring obligation, deadline or enabling tool. Owner hours fall via `ownerWorkOutcome`, but the agent is never told how many hours to cover, so the owner-capacity → labour → payroll → solvency chain has a silent gap. | `src/farmbench/engine/owner-lifecycle.ts#requiredHiredCoverageShare:165` (0 callers); contrast `advanceOwnerIllnessNight` caller `labor-system.ts:685`; `ownerWorkOutcome` `labor.ts:573` | Call `requiredHiredCoverageShare` in the owner-injury night pass (or `ownerWorkOutcome`) and persist a coverage-share field plus a notice/alert with `enablingTool: 'hire_contractor'` (or `hire_worker`) sized to the missing hours; surface it in `get_owner_status` and observability. | Roll a seeded injury that removes 50% of owner hours; assert a coverage obligation notice with the exact missing-hour share and a named hiring tool. | With no injury and no lifecycle seam; assert no coverage obligation is published (neutral). |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Owner wellbeing/injury night pass wired (`labor-system.ts#advanceOwnerWellbeingTick`, `#rollOwnerInjury`, source-verified).
- Owner-death terminal condition consumed by facade/operations (`facade.ts:312`, `operations.ts:837`, source-verified).
- Payroll Night order and insolvency path wired (`finance-system.ts#createFinanceSystem`, `lending-night.ts`, source-verified).

## Checked non-findings (no grounded defect)

- `ownerInjuryProbability` and `advanceOwnerWellbeing` derive from seeded wellbeing state, not caller labels (`wellbeing-system.ts:73,201`).
- Hired workers raise the shared crew pool (`capacity.ts:227`) and bind work orders (`scheduler/index.ts:717`).
- `isRunOverByOwnerDeath` ends the run through live consumers (not a dead helper).
- Recovery notice and illness countdown are live (`owner-lifecycle.ts:120,185`).
