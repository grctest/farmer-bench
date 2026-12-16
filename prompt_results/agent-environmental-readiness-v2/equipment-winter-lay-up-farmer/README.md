# Equipment winter lay-up — agent-readiness audit

Lens: winter lay-up of idle equipment; fogging, fuelling and storing machines before the
frozen months. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Lay-up is a real paid state that protects machines from cold
soak, but the Night pass is hard-coded to lay everything up automatically, making the agent
request path dead code, and no paired lens proves the cost pays.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status shows `laidUp`, shed, winter flags. |
| 2 | Deadline | [02-deadline.md](02-deadline.md) | Freezing window is day-based; no pre-season signal. |
| 3 | Lay-up action | [03-lay-up-action.md](03-lay-up-action.md) | `lay_up_machine` and the Night pass both cost 8,500c. |
| 4 | Enforcement | [04-enforcement.md](04-enforcement.md) | Protection is real; the Night pass ignores `layUpRequested`. |
| 5 | Cold exposure | [05-cold-exposure.md](05-cold-exposure.md) | Unstored machines lose condition; capped per the prompt note. |
| 6 | Cost and NAV | [06-cost-and-nav.md](06-cost-and-nav.md) | Repairs debit is balanced; avoided loss shows in resale. |
| 7 | Profit | [07-profit.md](07-profit.md) | No lay-up lens; a 1-day proxy. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
