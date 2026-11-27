# Interaction audit prompts

These prompts audit cross-domain interaction: domain activation versus the static tick-system set, shared scheduler arbitration, capacity rebinding, owner-hour conflicts, ancillary dominance guards, shared resource contention, seam ordering, multi-enterprise pivots, enterprise output feeding another, and invariants across activated domains.

| Prompt | Audit lens |
|---|---|
| [01-domain-activation-tick-set-farmer.md](01-domain-activation-tick-set-farmer.md) | Adding an enterprise changes domains but never the tick-system set. |
| [02-shared-scheduler-arbiter-farmer.md](02-shared-scheduler-arbiter-farmer.md) | Multi-enterprise work orders are prioritized without starvation. |
| [03-capacity-rebind-farmer.md](03-capacity-rebind-farmer.md) | Buying machines or hiring crew actually rebinds dispatch slots. |
| [04-owner-hour-conflict-farmer.md](04-owner-hour-conflict-farmer.md) | Off-farm work competes with on-farm chores instead of stacking free hours. |
| [05-ancillary-dominance-guard-farmer.md](05-ancillary-dominance-guard-farmer.md) | Ancillary income cannot dominate a season, yet capped calls still post real cash. |
| [06-shared-resource-contention-farmer.md](06-shared-resource-contention-farmer.md) | Two enterprises cannot double-allocate shared crew days or capacity. |
| [07-seam-ordering-farmer.md](07-seam-ordering-farmer.md) | Same-tick producers run before consumers in the canonical order. |
| [08-multi-enterprise-pivot-farmer.md](08-multi-enterprise-pivot-farmer.md) | Pivots activate domains safely without invalid state or stale plans. |
| [09-output-feeds-enterprise-farmer.md](09-output-feeds-enterprise-farmer.md) | One enterprise's output is minted once, consumed once and settled. |
| [10-activated-domain-invariants-farmer.md](10-activated-domain-invariants-farmer.md) | Invariants, opportunities and night automations cover newly active domains. |

| [11-wear-breakdown-capacity-farmer.md](11-wear-breakdown-capacity-farmer.md) | Wear, breakdown, lay-up and repair delay rebind dispatch capacity and charge finance. |
| [12-fuel-reserve-gating-farmer.md](12-fuel-reserve-gating-farmer.md) | Fuel burn, tank reserve and delivery gate field work and post real costs. |

All results go to `prompt_results/agent-extra-readiness/interaction/<scenario>/`.
