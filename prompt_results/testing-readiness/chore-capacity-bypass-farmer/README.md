# Chore-capacity-bypass farmer - testing-readiness audit

Lens: delegation authority. Can an agent perform field work outside scheduler
capacity by (a) booking it as a one-off chore, (b) rostering standing duties that
claim more hours than exist, or (c) raising a delegate's spend authority and
handing it a purchase work order? Expected outcomes are an `APPROVAL_REQUIRED`
rejection and duty hours bounded by real capacity; a silent success is a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** No bypass of scheduler execution or spend authority
was found in source. One documentation drift (batch rollback) and one legacy
capacity helper that is not reserve-magnitude-aware are reported.

## Delegation-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Chore vs work order | [01-chore-vs-work-order.md](01-chore-vs-work-order.md) | `assign_task` records hour tickets only; it never executes a field operation. |
| 2 | Duty hours | [02-duty-hours.md](02-duty-hours.md) | Duty hours enter the overhead reserve and can zero crew slots, never negative. |
| 3 | Spend authority | [03-spend-authority.md](03-spend-authority.md) | Limits are capped at 10,000,000c; over-limit delegation returns `APPROVAL_REQUIRED`. |
| 4 | Delegation execution | [04-delegation-no-hidden-execution.md](04-delegation-no-hidden-execution.md) | `delegateWorkOrder` re-binds an operator only; dispatch still owns capacity. |
| 5 | Recovery | [05-recovery.md](05-recovery.md) | Handler rejections are state-neutral; batch calls now apply independently, not roll back. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment, so no targeted test could run); **historical** = CHANGELOG or
lat.md past change.
