# Deadline horizon - agent-readiness audit

Lens: payables, named contract dates and the RMA cutoff enter deadlines in time
to act.
Persona: an AI agent on a fixed-seed (`--seed 1`) season reads the deadlines
slice each phase, watching whether an approaching payable, a named contract
date and an RMA insurance cutoff appear before their action lapses.

**Verdict: READY-WITH-GAPS.** The observation merges a short near-term window
with a 60-day named-deadline horizon and sorts them, so long-horizon dates are not crowded out by payables. But several named deadlines (premium due, policy dues, certification expiry) carry no enabling tool, and named deadlines older than seven days silently drop out even when unpaid.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Deadline slice on every observation. |
| 2 | Obligation source | [02-obligation-source.md](02-obligation-source.md) | Live state-derived payables, 30-day default. |
| 3 | Payable window | [03-payable-window.md](03-payable-window.md) | Near-term is 3 days and has no lower bound. |
| 4 | Named deadlines | [04-named-deadlines.md](04-named-deadlines.md) | 60-day horizon, some without tools. |
| 5 | Deadline slice | [05-deadline-slice.md](05-deadline-slice.md) | Merged and sorted; -7 floor drops overdue. |
| 6 | Action | [06-action.md](06-action.md) | Tool-bearing deadlines resolve; tool-less do not. |
| 7 | Feedback | [07-feedback.md](07-feedback.md) | State-derived ids clear when settled. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No deadline-horizon probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
