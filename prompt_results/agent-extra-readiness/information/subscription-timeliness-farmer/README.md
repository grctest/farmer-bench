# Subscription-timeliness farmer

Lens: subscriptions buy real fidelity and timeliness, not just better-looking metadata.

## Overall verdict

**Fully functional** for the audited loop (unchanged by the enhancement pass). `subscribe` is a real prepaid cash debit, active records persist and are filtered by expiry, covered sources get a genuinely waived visit fee, `advisedLagDays` shortens both the delivery day and the staleness noise, `adviceSubscriptionMultiplier` and `scoutingSubscriptionMultiplier` tighten the actual reading noise, and a fresher price signal can move a spot sale inside the published cap. Two Low findings concern misleading metadata (the combined `noiseMultiplier` headline is not the per-source number advice uses, and `weather_premium` changes forecast detail rather than noise). Evidence is source-verified only; the fixed-seed A/B was not re-probed.

Enhancement pass: 2 confirmed, 1 corrected (F2's scope - the multiplier also reaches scouting), 0 invalidated, 0 new. The overall verdict stands. Runtime not re-probed.

- Technical result: purchase, persistence, fidelity, timeliness, cost waiver and a decision path are all live.
- Economic result: the subscription is a prepaid cost with a real advice-timeliness payoff, not a cosmetic label. Not re-probed at runtime.

## Stage index

1. [Orientation](./stage-1-orientation.md)
2. [Tool exposure](./stage-2-tool-exposure.md)
3. [Fidelity effect](./stage-3-fidelity-effect.md)
4. [Timeliness](./stage-4-timeliness.md)
5. [Reading delivery](./stage-5-reading-delivery.md)
6. [Cost settlement](./stage-6-cost-settlement.md)
7. [Decision effect](./stage-7-decision-effect.md)
8. [Evidence and settlement](./stage-8-evidence-and-settlement.md)

Plus [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
