# Stage 11 - Profit and invariants

**Verdict: Not established (economic)** (source-verified technically).

| Gate | Evidence | Class |
|---|---|---|
| Cost | 4,000,000c capital + 240,000c/yr + 2 kW | source-verified |
| Benefit | 1 h/day labour saved; manure reduced 40%/night (a cost, AS-F01) | source-verified |
| Invariants | `assertStateInvariants` at Night close; manure stock cannot go negative due to the `Math.max(0, ...)` | source-verified |
| Net | likely negative unless the manure loss avoids an overflow penalty | not established |

## Findings

- Economic viability: not established, and source suggests negative: the asset's only state effect is a manure loss while charging capital, service and power. The labour saving (1 h/day) is real but cannot plausibly repay 4M capital plus 240k/yr at realistic wages.
- Suggested probe (authorisation required): seed 1, 60-head swine/feedlot pen with full manure storage; run with and without the scraper; compare manure store kilograms, nutrient value, welfare and NAV over 365 days.
