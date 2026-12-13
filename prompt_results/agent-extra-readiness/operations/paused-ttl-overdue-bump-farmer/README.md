# Paused-TTL / overdue-bump farmer - agentic readiness audit

Narrow lens: **paused orders cancel at the bounded TTL while overdue orders get only a bounded nightly priority bump** across the public tool surface and the 365-day season.

- **Verdict:** both bounds are live and observable. The Night pass cancels paused orders at 21 days and bumps overdue orders at most 7 times using a persisted `overdueBumps` counter; `autoResumeDecision` is the shared resume/refusal state machine, and `carryoverObservation` publishes paused days, machine-hold remaining, overdue days, bumps and caps to the agent. One medium and five low-severity defects were found; no unbounded bump or premature cancel path exists, but the repair-downtime resume skips the bounded resume gates.
- **Severity counts:** Critical 0, High 0, Medium 1, Low 5. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - paused/overdue status, counters, resume rules.
2. [Pause creation](stage-2-pause-creation.md) - breakdown/operator-gap pauses with a running clock.
3. [TTL boundary](stage-3-ttl-boundary.md) - `AUTO_CANCEL_PAUSED_DAYS`.
4. [Overdue bump](stage-4-overdue-bump.md) - `OVERDUE_BUMP_CAP`.
5. [Overdue cancel](stage-5-overdue-cancel.md) - `OVERDUE_AUTO_CANCEL_DAYS`.
6. [Resume decision](stage-6-resume-decision.md) - `autoResumeDecision`.
7. [Resume probe](stage-7-resume-probe.md) - repair + reactivate inside the TTL.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - settled state or advisory.

## Design sources

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/scheduler.md#Scheduling loop`
- `README.md` (root)
