# Carryover-resume farmer audit

Narrow lens: paused and overdue orders follow bounded resume and cancel rules - are those rules live, observable and correct?

- Prompt: `prompts/extra-prompts/operations/07-carryover-resume-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon; the persona pauses orders, sets resume conditions, lets days pass, and checks the machine-hold and overdue bounds and generic-cancel bypasses.
- Runtime: **not re-probed** (source-only batch; no dispatcher probe executed).
- Design docs read: `lat.md/scheduler.md#Carry-over and resume`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Work orders`, `README.md`.

## Overall verdict: **Bounds are real and enforced; bookkeeping and edge cases diverge**

`MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_AUTO_CANCEL_DAYS` and `OVERDUE_BUMP_CAP` are concrete numbers with live enforcement in the Night pass, and `autoResumeDecision` gates every resume entry point (Night, activate, resume, plan). Resume conditions persist on the order, are parsed strictly and are checked against observed state. The gaps are: the Night stale-cancel path re-derives the pause cap instead of the documented single comparator and bypasses the resume-decision bookkeeping; the priced sunk-cost field has no caller; the machine-hold remaining-days readout is a day ahead of the actual release; `set_resume_conditions` mutates terminal orders; and an operator-pause auto-resume exists that the docs deny.

### Technical result

- Paused orders, conditions, age visible: **verified** (`carryoverObservation`).
- `setResumeConditions` persists: **verified** (with terminal-order gap `FB-07-04`).
- `resumeConditionsMet` gates auto-resume: **verified** (observed state supplied on live paths).
- `autoResumeDecision` used by every resume path: **verified** (Night, tools, plan).
- `MACHINE_HOLD_DAYS` honored: **verified as a retention bound; readout off by one** (`FB-07-03`).
- `OVERDUE_AUTO_CANCEL_DAYS` honored: **verified** (Night pass).
- Generic cancel / Night pass bypass the decision: **partly confirmed** (`FB-07-01`).
- Doc's "single comparator" claim: **false** (`FB-07-01`).
- Priced cancellation: **advisory-only** (`FB-07-02`).
- Operator pauses never auto-resumed: **false for machine breakdown** (`FB-07-05`).

### Economic result

Not a profitability audit; `FB-07-02` means the documented sunk-cost booking never happens, so no cash is affected - the mechanism is inert.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Set conditions](stage-2-set-conditions.md)
3. [Condition check](stage-3-condition-check.md)
4. [Auto resume](stage-4-auto-resume.md)
5. [Machine hold](stage-5-machine-hold.md)
6. [Overdue cancel](stage-6-overdue-cancel.md)
7. [Bypass probe](stage-7-bypass-probe.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Finding counts: Critical 0 · High 0 · Medium 0 · Low 5.
