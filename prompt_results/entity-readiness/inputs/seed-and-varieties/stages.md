# Stage index — `seed-*` / variety ids

This file is an index only. Each stage has its own document with a gate summary,
the complete source trace (tool/schema → registration → handler → engine mutation →
scheduler/Night → persisted state/invariants → observation → ledger/NAV) and an
evidence matrix.

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity and catalog | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) | Partially functional |
| 2 | Purchase and inventory | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) | Fully functional |
| 3 | Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | Partially functional |
| 4 | Best and worst use | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) | Partially functional |
| 5 | Interaction with the enterprise | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) | Partially functional |
| 6 | Observation and alerts | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | Fully functional |
| 7 | Failure modes and recovery | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | Fully functional |
| 8 | Profit, invariants and repeatability | [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md) | Not verifiable |

Gates: **E**xposed, **R**eachable, **e**Xecuted, **E**ffective (written as `Eff`),
**O**bservable/recoverable, **S**ettled/durable, **P** repeatable/economical.

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon. Source-only;
runtime not re-probed.
