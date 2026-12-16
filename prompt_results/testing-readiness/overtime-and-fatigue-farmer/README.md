# Overtime-and-fatigue farmer — testing-readiness audit

Lens: fatigue and pay withholding. The agent books unlimited overtime, skips critical task
review, and treats a day-one hire as fully productive. Fixed seed assumed (`--seed 1`); no
live model provider is invoked.

**Verdict: READY.** Fatigue accumulates only past eight hours, is capped and recovered at
Night, and gates availability at 90; the daily 1.5× shift cap is shared by chores and
scheduled work; critical unreviewed work fails closed and pay is withheld on a failed review
with a release path; onboarding slows new hands for the full ramp; and crew slots reserve
overhead hours.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Fatigue accumulation | [01-fatigue-accumulation.md](01-fatigue-accumulation.md) | `5 × (hours − 8)`, cap 100, 12/night recovery. |
| 2 | Pay withholding and review | [02-pay-withholding-and-review.md](02-pay-withholding-and-review.md) | Failed review withholds; `verify_task` releases. |
| 3 | Onboarding ramp | [03-onboarding-ramp.md](03-onboarding-ramp.md) | 14 days (+2 in peak), 1.25× hours, skill 0.8 ends it. |
| 4 | Capacity ceiling | [04-capacity-ceiling.md](04-capacity-ceiling.md) | 1.5× shift cap and overhead reserve. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
