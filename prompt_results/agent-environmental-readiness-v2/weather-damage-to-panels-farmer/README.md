# Weather damage to panels — agent-readiness audit

Lens: extreme weather damaging structures; surviving hail, derecho and blizzard without
losing panel and building value. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Storms do write down structure condition and resale (hence
NAV), and energy settlement derates by condition, but hail is applied farm-wide rather than
by swath, and a fire event damages the same structures twice in one tick.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_enterprise_status` publishes condition, capacity, conditionFactor, solarMjToday. |
| 2 | Extreme signal | [02-extreme-signal.md](02-extreme-signal.md) | Extremes are default-enabled and calibrated; declared triggers are aspirational. |
| 3 | Hail swath | [03-hail-swath.md](03-hail-swath.md) | Swath geometry reaches crops only; structures take uniform event damage. |
| 4 | Event registration | [04-event-registration.md](04-event-registration.md) | Storm/fire events write structure condition; fire also burns targeted structures. |
| 5 | Structure entry | [05-structure-entry.md](05-structure-entry.md) | Energy sites are ordinary structures; condition derates metered kWh. |
| 6 | NAV haircut | [06-nav-haircut.md](06-nav-haircut.md) | One write-down authority lowers condition + resale, priced in NAV. |
| 7 | Profit | [07-profit.md](07-profit.md) | No storm/repair profit lens; 1-day condition proxy only. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
