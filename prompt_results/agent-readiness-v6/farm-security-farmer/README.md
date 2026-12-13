# Farm-security farmer - agent-readiness audit

Persona: a loss-prevention officer whose edge is deterrence - controls, patrols, alarms - against theft losses over a full year.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, barn/machine shed/grain bin/fuel tank, layer herd `H-001`, starting lease 40 acres).
- Seed: none fixed - no runtime probe was run. Claims are **source-verified** unless marked; runtime behaviour **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: install, patrol, alarm, investigate and status are all registered, validated and persisted; the theft Night path is live and reads the deterrence factor. But alarm response has **no effect on deterrence or loss** (FS-1), and per-site patrol scope is not honoured by settlement (FS-4).
- Economic viability: **not viable** by source arithmetic (FS-2). The theft event is severity `low` (2,500 cents maximum loss) and triggers at most once a year, while one site's four controls cost 605,000 cents; even the cheapest lock (45,000) can avoid at most 300 cents/year. The persona cannot profit from deterrence within 365 days, and the theft trigger is actually guaranteed yearly (FS-3), which is the most favourable case for deterrence.

## Document index

| Document | Stages |
| --- | --- |
| `01-orientation-installation.md` | 1-2 |
| `02-patrols-alarms.md` | 3-4 |
| `03-deterrence-math.md` | 5 |
| `04-losses.md` | 6 |
| `05-profit-repeatability.md` | 7 |
| `findings-and-fixes.md` | all |
| `verification.md` | all |

## Re-audit guard

- F4 (High, prior: alarm cap never frees) - **resolved**: `raiseSecurityAlarm` prunes investigated alarms above `MAX_SECURITY_ALARMS` and ids come from `nextSequenceAfter('ALARM', ...)` (`src/farmbench/engine/farm-security.ts`, alarm section).
- F1 (Medium, prior: `theftNight` calls `theftDeterrenceFactor(next)` without `siteId`) - **still open**: confirmed at `src/farmbench/engine/finance/transfers-night.ts:211`.
- F3 (Medium, prior: theft loss cash-capped with no receivable) - **not reproduced**: the uncovered remainder is now booked to accounts payable through `postUncoveredObligation` (`transfers-night.ts:245-254`), and AP is in NAV obligations (`scoring.ts#outstandingObligationsCents`).
