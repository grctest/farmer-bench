# Solo do-it-yourself farmer (no employees)

Narrow strategy: the farmer who does everything alone - never hires, never uses
`assign_task`, never delegates a work order. The owner is the whole crew.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe, harness run, test
suite or live model provider was used. Every claim is **source-verified**; runtime
behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the solo loop is supported. `capacityResourcesForState` derives
  crew as `1 + employed` (never a phantom floor), the owner can bind orders in every
  phase, `advance_one_day` cascades a full day with a bounded guard and a bankruptcy
  break, owner wellbeing advances at Night, the scheduler resumes or cancels paused
  orders with specific reasons, and `crewHint` honestly says a solo run is viable and
  hiring is optional. Owner-only farms still run every Night domain pass.
- **Economic result:** no fixed-seed no-hire margin exists, and the dated mixed
  reference is unprofitable on seeds 1-3 (prior SOLO-01 still open). Source-defined owner
  capacity is only partially binding: the 12-hour cap is a readout, not a gate in
  interactive phases, and the Night overtime ceiling is computed as `cap x 1.5 = 18h`.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition |
| [stage-3-work-execution.md](stage-3-work-execution.md) | Work execution |
| [stage-4-daily-life-loop.md](stage-4-daily-life-loop.md) | Daily life loop |
| [stage-5-rest-resume.md](stage-5-rest-resume.md) | Rest and resume |
| [stage-6-production-sale.md](stage-6-production-sale.md) | Production and sale |
| [stage-7-profit.md](stage-7-profit.md) | Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
  `lat.md/runner-internals.md`, `lat.md/community-welfare.md`
- `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`
- `lat.md/crops.md`, `lat.md/livestock.md`, `lat.md/crop-operations.md`,
  `lat.md/finance.md`, `lat.md/finance-night.md`
- The prompt names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md`; they do not exist in
  this workspace.

## Finding counts

Critical 0 · High 0 · Medium 2 · Low 2
