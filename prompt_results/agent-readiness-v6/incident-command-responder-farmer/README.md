# Incident-command responder farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/113-incident-command-responder-farmer.md`.

## Recorded setup

- Seed: `113`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Event-response grade is **advisory** unless a matching ledger/state mutation is found; the playbook action itself does post cash, so the grade is advisory while the action is not.
- Runtime: **not re-probed** - no dispatcher run, provider or test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Playbooks, once-keyed response costs and overdue losses are live; an escalated incident resets to `open`, incidents can be opened without a hazard, and contained incidents are never archived.
- Economic result: **Not established** (no runtime evidence).

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Trigger | [stage-1-trigger.md](stage-1-trigger.md) | Partially functional |
| 2 Playbook | [stage-2-playbook.md](stage-2-playbook.md) | Fully functional |
| 3 Response | [stage-3-response.md](stage-3-response.md) | Partially functional |
| 4 Containment | [stage-4-containment.md](stage-4-containment.md) | Fully functional (Low drift) |
| 5 Evidence | [stage-5-evidence.md](stage-5-evidence.md) | Fully functional (advisory grade) |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium, 3 Low |
| - | [verification.md](verification.md) | Symbols checked and limits |
