# Incident-command responder farmer - FarmBench audit

Narrow strategy: open and mitigate fire, flood, spill and outage incidents under deadlines, paying playbook costs once and avoiding compounding losses.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behavior was **not re-probed**. An event-response grade is treated as advisory unless a real ledger effect is found.

## Overall verdict: Partially functional

Technical result: playbooks are real and distinct, responses cost cash once, asset effects are applied, and overdue losses post once per deadline through the Night pass. Economic result: incidents are **caller-opened** - `open_incident` can start any documented kind with no active event or hazard - so the trigger is agent-invented rather than world-driven, and the response score is advisory.

## Documents

- [stage-1-trigger.md](stage-1-trigger.md)
- [stage-2-playbook.md](stage-2-playbook.md)
- [stage-3-response.md](stage-3-response.md)
- [stage-4-containment.md](stage-4-containment.md)
- [stage-5-evidence.md](stage-5-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 - High 0 - Medium 1 - Low 2.
