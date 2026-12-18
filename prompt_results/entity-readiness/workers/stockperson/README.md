# Stockperson specialty entity audit (`stockperson`, label "Stock handling and health", minSkill 0.5)

**Re-run against current source.** Source-only audit; no dispatcher/runtime probe was performed (no operator authorization for a fixed-seed probe; per the operator instruction, runtime behavior was not re-probed). All findings below are **source-verified** against the files/symbols named in each stage document. Committed artifacts and prior reports are treated as historical leads only.

## Evidence context

- Runtime evidence: **none** (no seed/ruleset/scenario was executed).
- Notional persona context carried from the prior report as **historical** only: seed `farmbench-audit-stockperson-01`, ruleset `standard`, opening scenario "cow-calf herd with one livestock hand", horizon 365 days. It is not used to establish any current behavior.
- Current-source snapshots used: `src/farmbench/engine/workforce.ts`, `labor.ts`, `labor-system.ts`, `labour-management.ts`, `labour-ramp.ts`, `task-assignments.ts`, `delegation.ts`, `crew-morale.ts`, `worker-performance.ts`, `care.ts`, `herd-health-programme.ts`, `herd-work.ts`, `routine-husbandry.ts`, `livestock-husbandry.ts`, `scheduler/index.ts`, `observe.ts`, `observe-views.ts`, `state/invariants*.ts`, `tools/registry/{workforce,labor,labor-training,labor-payroll,labor-performance,herd-health,herd-work,animal-care}.ts`, `tools/livestock/registry-livestock-parasites.ts`, `tools/registry.ts`, and the `lat.md` design docs named in the prompt.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The specialty definition, skill floor, assignment seam, certification path, skill-gated care chores/diagnostics/herd-work, night-work exposure, payroll, morale, injury/illness/quit and observation are real and wired. Three source gaps remain: Night standing-duty rounds skip the care-task supply cost and reserve settlement; no stockperson work-order mapping exists and direct `manage_livestock` stock actions are ungated; and neither drench path reduces the recorded parasite burden.
- **Economic: Partially functional (profitability not inferred).** There is **no separate stockperson wage band** (four bands only in `catalog/data/labour/labour.json`; `WorkerRole` has no `stockperson`); pay flows from the hired `livestock` role band via `updateWorkerDay`/`settleWorkerPay`/`pay_payroll`. Treatment costs, payroll penalties and workers' comp are priced on the day paths, but the Night roster path grants care-task health effects without posting `CARE_TASK_SPECS[task].costCents`, so some health gains are free. Generic reference profitability and one seed do not establish stockperson profitability.

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | STK-01 |
| Medium | 2 | STK-02, STK-03 |
| Low | 2 | STK-04, STK-05 |

Top findings: **STK-01** (Night duty rounds bypass care-task cost and reserve settlement), **STK-02** (no `SPECIALTY_FOR_OPERATION` stockperson entry; direct `manage_livestock` stock actions ungated), **STK-03** (drench leaves `fecEpg` unchanged).

## Documents

| Gate / stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Partial |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Partial |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md).

The 12 stockperson-specific prompts in section 3 of the audit spec are mapped into these seven gate documents; each document names the stage numbers it covers.
