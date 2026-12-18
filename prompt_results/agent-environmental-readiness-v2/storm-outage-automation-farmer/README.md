# Storm-outage automation — agent-readiness audit (re-audit)

Lens: storm-driven grid outages; keeping critical systems running while standing automation
rules stop safely. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

This is a static re-audit after remediation: it reads the design docs, `README.md`, `src/`
and the previous report, and runs no tests, check chain or season. **No runtime probe was
run.**

**Verdict: READY-WITH-GAPS.** The outage → fuel → automation-skip → restore loop is real
state with real ledger and side-effects, but the continuity economics are exploitable
(repeatable generator registration), the power-outage incident playbook cannot mitigate
power loss, and the profit lens still prices a stamped proxy instead of the mechanic.
Evidence-grade: not yet.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status exposes grid/fuel/switch/alerts; pause and reserve readouts live only in the observation, and the reserve formula contradicts the burn. |
| 2 | Outage report | [02-outage-report.md](02-outage-report.md) | Outages are modelled and shared with storms, but `extend`/`cause` are advertised yet rejected by the schema; no per-year cap. |
| 3 | Fuel burn | [03-fuel-burn.md](03-fuel-burn.md) | Fuel burns nightly and posts cash, but load is ignored, the litre is charged twice, and registration stacks cheap capacity. |
| 4 | Automation skip | [04-automation-skip.md](04-automation-skip.md) | Rules record `power_unavailable` and skip; notice flooding evicts the prompt window and shedding is all-or-nothing. |
| 5 | Compound disaster | [05-compound-disaster.md](05-compound-disaster.md) | Campaign outage steps now cut the grid, but declared severity/duration are ignored and the playbook actions are not power actions. |
| 6 | Recovery | [06-recovery.md](06-recovery.md) | The grid restores at zero remaining nights; there is no restore notice, cost attribution, or correct cross-year deadline. |
| 7 | Profit | [07-profit.md](07-profit.md) | No storm-continuity counterfactual; the sole storm lens stamps `availabilityFactor` and the NAV bucket switch has no public surface. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact
fixes.

## Finding counts

- Previous report: 5 findings — 0 fully resolved, 1 partially resolved (F1), 4 still present
  (F2–F5).
- Prompt remediation claim F-01 (campaign power-outage step cuts the grid): confirmed
  resolved.
- New findings: 16 (2 High, 9 Medium, 5 Low).
- Open now: 21 (3 High, 13 Medium, 5 Low). No Critical.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none** in this re-audit); **historical** =
CHANGELOG/lat.md past change.
