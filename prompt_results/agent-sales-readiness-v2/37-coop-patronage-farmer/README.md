# Co-op patronage — agent-readiness audit

Lens: half cash and half equity with a NAV haircut, capital calls and failure write-down. Persona: an
AI agent running one fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** The patronage split is live and once-keyed on the Night path, equity is
carried in NAV at a 15% haircut, capital calls really remove cash, and a failed co-op writes down the
ledger and state equity with a standing hit. Gap: patronage only settles on day 365, so a run that
ends early earns nothing, and the forced-liquidation basis gives co-op equity no extra discount.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Equity, haircut and due calls exposed. |
| 2 | Split | [02-split.md](02-split.md) | 50/50 with remainder to equity. |
| 3 | NAV haircut | [03-nav-haircut.md](03-nav-haircut.md) | 15% applied in scoring; forced = par. |
| 4 | Night posting | [04-night-posting.md](04-night-posting.md) | `patronageNight` posts once on day 365. |
| 5 | Capital calls | [05-capital-calls.md](05-capital-calls.md) | Cash debited, equity credited, capped deferrals. |
| 6 | Failure | [06-failure.md](06-failure.md) | Ledger + equity wiped, standing cut. |
| 7 | Tools | [07-tools.md](07-tools.md) | Finance tools expose the actions. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash/equity/NAV all move. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
