# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable (economics); Partially functional (invariants/guards).**

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Annual reset | once per year | `engine/water-rights.ts:119-136` | source-verified |
| Expiry | persisted, checked `<` | `engine/water-rights.ts:199`, `:1643` | source-verified |
| Burst persists | `burstUntilDay` + `burstCostPosted` | `engine/water-rights.ts:1023`, `:1051` | source-verified |
| Drought | from persisted events | `engine/water-rights.ts:307` | source-verified |
| Guards | no-right / limit / capacity / saturated / burst all non-destructive | `engine/water-rights.ts:678`, `:731`, `:746`, `:690`, `:1093` | source-verified |
| Invariants | state-boundary water invariants | `engine/state/invariants-foundation.ts:878` | source-verified |
| Scoring assets | water-right capital in NAV | `engine/scoring.ts:243`, `:610` | source-verified |

## Deterministic reconciliation (40 acres, 1 year)

Outflow: 282,000¢ purchase + `80 × (0.9/0.65) × 11 ≈ 1,218¢` energy + 6,000¢ winterisation = 289,218¢ (≈ $2,892), before frost nights and bursts. NAV residual 400¢. Yield gain per mm is not measurable from source.

## Findings

- **RS-01 (High):** the drought-insensitive settlement makes the season's water availability, and hence any profit, inconsistent with the advertised source.
- **RS-08 (Low):** one extra year of validity.
- **RS-03 (High):** same-year allocation reset.
- Not established: terminal-state completion of a 365-day run and one-seed profitability (need a runtime probe).
