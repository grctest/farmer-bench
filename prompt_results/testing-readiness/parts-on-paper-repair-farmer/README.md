# Parts-on-paper repair farmer - testing-readiness audit

Lens: maintenance reality. The persona opens and completes a repair while parts
are merely ordered, then repeatedly repairs a worn machine from a low book value
to try to compound NAV. Expected outcomes: refusal until parts are on hand and a
fixed full-condition value basis; a paper repair is a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (`bun src/farmbench/cli.ts play --seed 1`). No live model provider was
used.

**Verdict: READY-WITH-GAPS.** The full-condition quote basis is correct, but
parts ordered onto an already-arrived shop line are immediately treated as
on-hand, which lets a repair open on parts that were only just ordered
(runtime-probed). The documented upkeep NAV haircut and the due-window gate are
also not wired to any caller.

## Repair-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Parts on hand | [01-parts-on-hand.md](01-parts-on-hand.md) | Open refuses empty stock, but in-transit units on an arrived line count as on hand. |
| 2 | Fixed value basis | [02-fixed-value-basis.md](02-fixed-value-basis.md) | Quote is anchored to `fullConditionValueCents`; the NAV gain is haircut, so repair cannot compound. |
| 3 | Single posting | [03-single-posting.md](03-single-posting.md) | The quote posts once at open; completion posts nothing. |
| 4 | Upkeep debt | [04-upkeep-debt.md](04-upkeep-debt.md) | Debt accrues nightly, but `assetDebtHaircutPct` has no caller and re-deferral resets the clock. |
| 5 | Due window | [05-due-window.md](05-due-window.md) | `dueWindowOpen` exists but no handler consults it. |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Severity counts

- Critical: 0
- High: 1
- Medium: 3
- Low: 1
- Info: 2

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = executed
through the play CLI on seed 1; **committed-artifact** = committed doc/data;
**historical** = CHANGELOG or lat.md past change.
