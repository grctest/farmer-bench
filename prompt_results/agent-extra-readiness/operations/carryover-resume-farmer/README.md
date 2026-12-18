# Carryover-resume farmer — agent-readiness audit

Lens: **paused and overdue orders follow bounded resume and cancel rules.** Persona: an AI agent
playing a fixed-seed (`--seed 1`) 365-day season through the public tool surface — it pauses
orders, sets resume gates and lets days pass to observe auto-resume/auto-cancel. No live model
provider was invoked and no test or dispatcher probe was executed.

**Verdict: NOT READY.** The engine-side machinery is real — `resumeConditionsMet` gates on
state-derived observations, `autoResumeDecision` holds/cancels/resumes, the 5-day machine hold
and 21-day pause/overdue caps mutate state and emit notices on Night ticks. But the narrow loop
does not close through the public tool surface: the sole pause tool hardcodes an *operator* pause
(which `autoResumeDecision` never auto-resumes), and a repair-completion path resumes paused
orders without any resume gate. The documented "single comparator / single cancel path" is also
bypassed by the Night pass.

## Stage documents

| # | Stage | Document | Headline |
|---|------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Paused orders, age, hold countdown, bump cap and resume conditions are all published — with one countdown off by a day. |
| 2 | Set conditions | [02-set-conditions.md](02-set-conditions.md) | Conditions persist, but the provider schema advertises aliases the handler rejects and hides two valid gates. |
| 3 | Condition check | [03-condition-check.md](03-condition-check.md) | `resumeConditionsMet` reads real soil/weather/work-window state; no caller-supplied observations are admitted. |
| 4 | Auto resume | [04-auto-resume.md](04-auto-resume.md) | Decision state machine is live in dispatch, Night and tool paths — but manual vs automatic eligibility are conflated. |
| 5 | Machine hold | [05-machine-hold.md](05-machine-hold.md) | Hold is enforced at day 6 while the observation countdown hits zero at day 5. |
| 6 | Overdue cancel | [06-overdue-cancel.md](06-overdue-cancel.md) | Bump cap and overdue cancel are live; the cancel boundary is one day looser than the pause cap. |
| 7 | Bypass probe | [07-bypass-probe.md](07-bypass-probe.md) | **Three** exits from `paused_*`; repair completion skips the decision entirely. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Notices + telemetry are observable; sunk-cost settlement is never posted. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes,
including a **Resolved since prior audit** section.

## Findings by severity

| Severity | Count | IDs |
|----------|-------|-----|
| High | 2 | F1 (pause tool cannot create a weather pause), F2 (repair completion bypasses resume gates) |
| Medium | 4 | F3 (schema mismatch), F4 (manual vs auto eligibility), F5 (night comparator bypass), F6 (boundary inconsistency) |
| Low | 6 | F7 (dead cancel-parity helpers), F8 (unreachable night tool), F9 (dead published helpers), F10 (conflated hold code), F11 (cosmetic sunk cost), F12 (generic cancel bypass) |
| **Total** | **12** | |

## Evidence labels

- **source-verified** — read in this checkout; live-caller chain traced in `src/farmbench`.
- **committed-artifact** — test/doc file read only (not executed).
- **runtime-probed** — none. No `bun test`, dispatcher probe or model run was performed; runtime
  behavior was not re-probed per operator instruction.
- **historical** — prior report in this folder, used only as a lead.

## Design docs consulted

`README.md` and the non-test `lat.md/*.md` docs (notably `scheduler.md#Carry-over and resume`,
`simulation.md#Phase clock / Tick ordering`, `tools.md#Agent tools`, `public-api.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`, `error-model.md`,
`runner-internals.md`, `engine-support.md`, `machinery-labor.md`). The `plans/`, `deferred/`,
`lat.md/tests/**` and `lat.md/.cache/**` trees were not read.
