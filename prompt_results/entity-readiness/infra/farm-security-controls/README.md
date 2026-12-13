# Farm security controls (infrastructure asset entity) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-10-farm-security-controls.md`
**Entity:** the installable farm security controls (lighting, alarm, locks, GPS tracker), patrols and alarms.
**Evidence setup:** seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` diversified farm, horizon 365 days (`yearIndex 0`, days 1–365).
**Evidence classes:** source-verified = read from current `src/`; committed-artifact = checked-in test (never re-executed); runtime-probed = none.
**Runtime:** **not re-probed.** No dispatcher probe was authorized, so no path success/failure and no profitability figure is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Controls are a real, priced, bounded catalog; installs are unique per site/control, power-gated and capped; `theftDeterrenceFactor` is the single authority multiplied into the Night theft loss, and cameras are power-gated. Defects: the patrol bonus is structurally unreachable in settlement because the Night theft path calls the factor without a site id (S-H1); one investigated alarm regenerates a +2 neighbour-standing credit every seven days for the rest of the run (S-H2); expired controls are never pruned and permanently consume the 12-record cap (S-M1).
- **Economic result: Not verifiable.** No fixed-seed entity-level evidence. Controls cost 45,000–260,000c each, are expensed (no NAV asset), and the catalog theft event is 5%/year at 2,500c before deterrence. The patrol benefit is currently dead, so its 1,200c has no realized return; the alarm/investigation path is standing-positive only through the repeat defect.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 1 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Catalog identity | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | Functional |
| 2 Install | [stage-02-install.md](stage-02-install.md) | Functional; expiry pruning gap (S-M1) |
| 3 Patrol and alarm | [stage-03-patrol-alarm.md](stage-03-patrol-alarm.md) | Partially functional (S-H1, S-H2) |
| 4 Deterrence | [stage-04-deterrence.md](stage-04-deterrence.md) | Partially functional (S-H1) |
| 5 Settlement | [stage-05-settlement.md](stage-05-settlement.md) | Functional for cash/NAV; alarm standing repeats (S-H2) |

Method, queries and evidence-class summary: [verification.md](verification.md).
