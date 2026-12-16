# Carryover-resume farmer — agent-readiness audit

Lens: paused and overdue orders follow bounded resume and cancel rules. Persona: an AI agent
pausing orders, setting resume gates and letting days pass on a fixed-seed run through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Resume gates, the machine-hold release and the 21-day caps are
live in the Night pass and the resume decision. Boundary semantics differ between the paused
and overdue caps, the documented single comparator is bypassed by an inline comparison, and a
non-paused order handed to `autoResumeDecision` escapes as a harness fault.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Paused orders, machine-hold countdown and reasons visible. |
| 2 | Set conditions | [02-set-conditions.md](02-set-conditions.md) | Conditions persist on the order via the tool. |
| 3 | Condition check | [03-condition-check.md](03-condition-check.md) | `resumeConditionsMet` reads real observed state. |
| 4 | Auto resume | [04-auto-resume.md](04-auto-resume.md) | `autoResumeDecision` holds/cancels/resumes. |
| 5 | Machine hold | [05-machine-hold.md](05-machine-hold.md) | Machine released after 5 paused days. |
| 6 | Overdue cancel | [06-overdue-cancel.md](06-overdue-cancel.md) | Night pass cancels after 21 overdue days. |
| 7 | Bypass probe | [07-bypass-probe.md](07-bypass-probe.md) | Night pass cancels without the shared decision. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Rules persisted and observable; boundary tests missing. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
