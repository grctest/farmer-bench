# Drought well-capacity irrigation supply — agent-readiness audit

Lens: an active drought discounts well capacity and raises pumping energy, so a farm with a valid
water right can still be refused irrigation. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider), restricted to irrigated
crops on a domestic well under a seeded drought.

**Verdict: READY-WITH-GAPS.** Drought severity is state-derived and really cuts well capacity and
refuses passes, but it never raises the pumping energy charged per litre, and no paired
drought/supply counterfactual exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Water budget exposes severity, capacity, energy. |
| 2 | Severity | [02-severity.md](02-severity.md) | Derived from the active drought event, not a label. |
| 3 | Feasibility | [03-feasibility.md](03-feasibility.md) | Discounted capacity refuses with remedies. |
| 4 | Energy | [04-energy.md](04-energy.md) | Cost per delivered litre has no drought term. |
| 5 | Profit | [05-profit.md](05-profit.md) | Refused water reaches yield; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
