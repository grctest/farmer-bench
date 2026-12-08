# Stage 11 - Profit and invariants

**Verdict: Not established (economic)** (source-verified technically).

| Gate | Evidence | Class |
|---|---|---|
| Cost | 1,800,000c capital + 120,000c/yr + 4 kW | source-verified |
| Benefit | 0.75 h/day labour saved; +0.5 health/night in confinement | source-verified |
| Invariants | `assertStateInvariants` at Night close; health capped at 100 | source-verified |
| Net | depends on how much mortality the +0.5 health prevents | not established |

## Findings

- Economic viability: not established. The flat +0.5 health is small relative to 1.8M capital; the thermal effect that would justify the asset is missing (VN-F01).
- Suggested probe (authorisation required): seed 1, 40-head swine confinement, heatwave; run with and without the controller; compare health, mortality, feed intake and NAV. (Enhancement note: any authorised probe must use the standard fixed setup - seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - with the containment/heat sub-scenario layered on it. Runtime not re-probed here.)
