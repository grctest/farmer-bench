# Stage 11 - Profit, invariants and repeatability

**Verdict: Not established (economic)** (source-verified technically).

| Gate | Evidence | Class |
|---|---|---|
| Cost | 18,000,000c capital + 900,000c/yr service + 6 kW power | source-verified |
| Benefit | 4 h/day labour saved and missed-milking yield protection; no direct milk lot | source-verified |
| Invariants | `assertStateInvariants` runs at Night close | source-verified |
| Net | requires a fixed-seed run against a no-milker control | not verifiable |

## Findings

- Economic viability: not established. Whether 4 h/day saved plus the yield stamp repays 18M capital + 900k/yr depends on the simulated wage rate, milk price and how often milkings would otherwise be missed; that cannot be settled from source.
- Suggested probe (authorisation required): seed 1, dairy opening with 40 head; run A with no milker and run B with a serviced milker and `set_milking` rule; compare milk revenue, labour cost and NAV over 365 days. Acceptance: B's milk revenue + labour savings exceed its service cost, or the asset is economically negative.
