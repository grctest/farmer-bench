# Incident-command responder farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: open and mitigate fire,
flood, spill and outage incidents under deadlines, paying playbook costs once and
avoiding compounding losses. Runtime behavior was **not re-probed**; all claims
are **source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-113` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Opening scenario: standard opening farm
- Horizon: 365 days / four phases per day

An event-response grade is advisory unless a real ledger or state effect is
proven; this audit separates the two explicitly.

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-trigger.md](01-trigger.md) | Trigger | Partially functional |
| [02-playbook.md](02-playbook.md) | Playbook | Fully functional |
| [03-response.md](03-response.md) | Response | Partially functional |
| [04-containment.md](04-containment.md) | Containment | Fully functional |
| [05-evidence.md](05-evidence.md) | Evidence | Fully functional (advisory score) |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | F113-01, F113-02 (Medium); F113-03, F113-04 (Low) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Overall verdict

**Partially functional.** The playbook table, per-action once-keyed charges,
per-deadline unmitigated losses and Night wiring are live. The trigger surface
has no event prerequisite and stamps persistent asset-protection flags; a
response silently clears an incident's escalated status; and the deadline
reported by the response drifts from the deadline the alert and loss clock use.
