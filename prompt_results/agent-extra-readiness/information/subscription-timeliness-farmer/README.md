# Subscription-timeliness farmer — agent-readiness audit

Lens: subscriptions buy real fidelity and timeliness, not just better-looking metadata. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Subscribing is a real cash debit with owner hours, and the subscription multiplier and lag reduction really enter the paid advice noise, delivery day and fee waiver. But weather-topic reads from any source other than the paid weather service stage no decision signal at all, and the observation's headline noise multiplier is the portfolio product rather than the per-read fidelity.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Offers and `subscribe` are surfaced; per-source fidelity is in `get_subscriptions`. |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | `subscribe` at order 80, phase `*`, catalog-owned fidelity. |
| 3 | Fidelity effect | [03-fidelity-effect.md](03-fidelity-effect.md) | `subscriptionNoiseMultiplier` reaches scouting, strip trials and advice. |
| 4 | Timeliness | [04-timeliness.md](04-timeliness.md) | `advisedLagDays` moves `dueAt`; `advisedVisitCostCents` waives the fee. |
| 5 | Reading delivery | [05-reading-delivery.md](05-reading-delivery.md) | Noise scale changes the delivered value; weather topics only for one source. |
| 6 | Cost settlement | [06-cost-settlement.md](06-cost-settlement.md) | Visit cost posts to the ledger; subscription cost is expensed up front. |
| 7 | Decision effect | [07-decision-effect.md](07-decision-effect.md) | Tighter/later signals feed bounded sale and gate decisions. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed A/B prices subscriptions. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
