# Stage 11 - Profit and invariants

**Verdict: Not established (economic)** (source-verified technically).

| Gate | Evidence | Class |
|---|---|---|
| Cost | 1,200,000c capital + 90,000c/yr + 2 kW | source-verified |
| Benefit | 0.5 h/day saved; pivot uniformity +2/night; timely irrigation orders | source-verified |
| Invariants | `assertStateInvariants` at Night close; uniformity capped at 100 | source-verified |
| Net | depends on yield response to uniformity and on avoided crop loss | not established |

## Findings

- Economic viability: not established. The controller's tuning effect is bounded (uniformity to 100) and water delivery depends on activation.
- Suggested probe (authorisation required): seed 1, 40-acre pivot field under drought; run A without controller and run B with controller, auto-activation on and an operator present; compare soil water, crop yield and NAV.
