# Parts-on-paper repair farmer - testing-readiness audit

Lens: repair without parts and NAV compounding. The agent opens and completes a
repair while parts are merely ordered, then repeatedly repairs a worn machine
from a low book value to compound NAV. Expected outcomes: refusal until parts
are on hand and a fixed full-condition value basis; a paper repair would be a
finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Parts are consumed and cash is charged when the
job opens, completion is time-gated, and repair value is anchored to the
full-condition basis. Completion does not re-check parts (by design), and the
recorded-resale basis can drop on the first repair write.

## Repair-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Parts on hand | [01-parts-on-hand.md](01-parts-on-hand.md) | Open refuses without an on-hand part; parts are consumed at open. |
| 2 | Fixed value basis | [02-fixed-value-basis.md](02-fixed-value-basis.md) | The quote uses `fullConditionValueCents`, capped at +20 condition. |
| 3 | Single posting | [03-single-posting.md](03-single-posting.md) | The quote posts once at open; completion returns zero cost. |
| 4 | Upkeep debt | [04-upkeep-debt.md](04-upkeep-debt.md) | Deferred upkeep accrues time-weighted debt and a <=30% NAV haircut. |
| 5 | Due window | [05-due-window.md](05-due-window.md) | `dueWindowOpen` gates preventive work. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
