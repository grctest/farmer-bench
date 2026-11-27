# Observability audit prompts

These prompts audit what the agent can actually see: observation slices, notice caps, readiness views, opportunity rotation, deadline horizons, alert fan-in, phase wake, zone observability, freshness and fidelity levels.

| Prompt | Audit lens |
|---|---|
| [01-observation-surface-farmer.md](01-observation-surface-farmer.md) | Every actionable `Observation` slice appears on a seeded run. |
| [02-notice-cap-farmer.md](02-notice-cap-farmer.md) | Notice bursts cannot hide critical notices while reporting a smaller count. |
| [03-readiness-blind-spot-farmer.md](03-readiness-blind-spot-farmer.md) | Crew and herd readiness name the exact due chore and enabling tool. |
| [04-opportunity-rotation-farmer.md](04-opportunity-rotation-farmer.md) | Opportunities rotate to newly active domains across a pivot season. |
| [05-deadline-horizon-farmer.md](05-deadline-horizon-farmer.md) | Payables, named contract dates and the RMA cutoff enter deadlines in time to act. |
| [06-cross-domain-alert-farmer.md](06-cross-domain-alert-farmer.md) | The alert fan-in preserves severity order, uniqueness and late-activating seams. |
| [07-phase-wake-farmer.md](07-phase-wake-farmer.md) | Multi-day sleep wakes only for configured critical alerts. |
| [08-zone-observability-farmer.md](08-zone-observability-farmer.md) | Zone alert cause chains and paged reads work in realism while standard stays unchanged. |
| [09-stale-observation-farmer.md](09-stale-observation-farmer.md) | The agent can distinguish fresh from stale readings before acting. |
| [10-fidelity-level-farmer.md](10-fidelity-level-farmer.md) | Full/noisy/delayed/missing views change only what the model sees. |

| [11-observation-delta-integrity-farmer.md](11-observation-delta-integrity-farmer.md) | Observation deltas report only real changes that reconcile to the full observation. |
| [12-prompt-budget-truncation-farmer.md](12-prompt-budget-truncation-farmer.md) | Final prompt-window trimming preserves decision-critical alerts, deadlines and enabling tools. |
| [13-tool-result-truncation-auditability-farmer.md](13-tool-result-truncation-auditability-farmer.md) | Oversized tool reads are bounded into a verifiable digest that preserves decision-critical fields. |

All results go to `prompt_results/agent-extra-readiness/observability/<scenario>/`.
