# Subscription timeliness farmer — audit index

**Verdict: MOSTLY FUNCTIONAL — paid fidelity, lag reduction and fee waiver are live and settled; delayed delivery only exists for market topics.**

Lens: subscriptions buy real fidelity and timeliness, not just better-looking metadata. Persona: an AI agent playing a fixed-seed (`--seed 1`) season, subscribing, paying the visit cost, then comparing noise, lag and delivered values before/after. **Method: source-verified only** — no runtime probe was run (`bun` unavailable); no executed A/B is claimed.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Catalog + tool surfaced |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Registered and routed |
| 3 Fidelity effect | [03-fidelity-effect.md](03-fidelity-effect.md) | Real reading change |
| 4 Timeliness | [04-timeliness.md](04-timeliness.md) | Lag changes dueAt |
| 5 Reading delivery | [05-reading-delivery.md](05-reading-delivery.md) | Market topics only |
| 6 Cost settlement | [06-cost-settlement.md](06-cost-settlement.md) | Real cash debit/waiver |
| 7 Decision effect | [07-decision-effect.md](07-decision-effect.md) | Bounded sale effect |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | A/B not executed |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 0 High, 1 Medium, 2 Low |

**Design anchor read:** `README.md`, `lat.md/information-programs.md#Sensors and subscriptions` (non-test docs only).

**Headline:** `advisedVisitCostCents` waives a covered source's fee, `advisedLagDays` shortens the staged-signal due date and tightens the immediate read, and `adviceSubscriptionMultiplier` changes the observed value. The gap is that non-market topics never stage a signal, so their advertised "lag" has no delivery consequence.
