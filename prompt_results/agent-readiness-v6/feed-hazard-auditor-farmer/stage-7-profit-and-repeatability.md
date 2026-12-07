# Stage 7 - Profit and repeatability

Goal: complete safe replacement and a second feeding cycle within 365 days;
verify avoided losses and mitigation costs reach cash or NAV; separate
technical support from economics.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Feed, storage and feed-safety actions |
| Reachable | Pass | Cash and inventory gates |
| Executed | Pass | Repeated feed and mitigation paths |
| Effective | Partial | Avoided mortality and disposal costs are source-derivable; net profitability is not |
| Observable/recoverable | Pass | Rejection codes and enabling tools |
| Settled/durable | Pass | Ledger posts for disposal and treatments |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run |

## Trace

- Avoided loss: hazard exposure raises `dailyMortality` and lowers
  `conditionDrift`; refusal/hold avoids both.
- Costs: `manage_feed_safety dispose` posts inventory/feed; copper treatment
  posts a veterinary/cash entry (`registry-livestock.ts:754-770`); drying and
  aeration consume machinery/labour.
- A second cycle re-uses the same lot and herd state, so it is structurally
  repeatable.
- Technical support: **partial** (see findings).
- Economic viability: **not established**. Source arithmetic cannot prove a
  positive margin, and no runtime probe was authorized.

## Notes

- Because egg/milk and mortality interactions are stochastic under the fixed
  seed, persona profitability must be measured with a real 365-day run, not
  inferred from the deterministic chore costs.
