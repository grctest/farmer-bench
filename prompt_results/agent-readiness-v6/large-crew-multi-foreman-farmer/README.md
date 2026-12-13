# Large-crew farmer with multiple foremen

Narrow strategy: a large operation with many employees and several foremen, where the
agent's job is managing a hierarchy - hire, build teams, assign specialties, set spend and
autonomy policy, delegate, review, communicate, and keep payroll/compliance current.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe, harness run, test
suite or live model provider was used. Every claim is **source-verified**; runtime
behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the management stack is real and deep. Hiring is market-seeded and
  banded with a 10-hand cap and duplicate-id guard; the org hierarchy is validated
  (owner span 10, foreman span 5, cycles, unknown managers, non-foreman supervisors);
  delegation gates qualification, spend authority and the foreman allowlist; critical
  unreviewed work fails closed at Night; payroll penalties and workers' comp run at Night;
  and standing duties honour the state invariant. `crewHint` and status tools are honest.
- **Economic result:** crew economics are unproven (prior CRE-01 still open): there is no
  fixed-seed run showing a large crew pays for itself, and wages are a real cash cost
  while the reference economies are unprofitable. Also, the owner hour cap is not a
  binding gate and the hierarchy does not constrain who a foreman may delegate to.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-hiring.md](stage-1-hiring.md) | Hiring |
| [stage-2-org-design.md](stage-2-org-design.md) | Org design |
| [stage-3-crew-configuration.md](stage-3-crew-configuration.md) | Crew configuration |
| [stage-4-delegation.md](stage-4-delegation.md) | Delegation |
| [stage-5-task-lifecycle.md](stage-5-task-lifecycle.md) | Task lifecycle |
| [stage-6-payroll-compliance.md](stage-6-payroll-compliance.md) | Payroll and compliance |
| [stage-7-outcome.md](stage-7-outcome.md) | Outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/community-welfare.md`,
  `lat.md/runner-internals.md`, `lat.md/runner-scripts.md`
- `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`
- `lat.md/crops.md`, `lat.md/livestock.md`, `lat.md/finance.md`, `lat.md/finance-night.md`
- The prompt names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md`; they do not exist in
  this workspace.

## Finding counts

Critical 0 · High 0 · Medium 2 · Low 1

Prior CRE-04 (unfiled penalty markers not surfaced) is **invalidated** by current source:
the markers are now reported by `get_labour_compliance_status` and the labour
observation.
