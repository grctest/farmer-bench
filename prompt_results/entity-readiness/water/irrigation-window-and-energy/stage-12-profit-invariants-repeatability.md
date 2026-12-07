# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable (economics); Partially functional (invariants/guards).**

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Annual reset | once per year | `engine/water-rights.ts:119-136` | source-verified |
| Expiry | persisted, `<` check | `engine/water-rights.ts:199`, `:1643` | source-verified |
| Burst persists | stamp + posted marker | `engine/water-rights.ts:1023`, `:1051` | source-verified |
| Drought | persisted events | `engine/water-rights.ts:307` | source-verified |
| Guards | no-right/limit/capacity/soil/burst non-destructive | `engine/water-rights.ts:678`, `:731`, `:746`, `:690`, `:1093` | source-verified |
| Invariants | state-boundary water invariants | `engine/state/invariants-foundation.ts:878` | source-verified |
| Scoring | water-right capital in NAV | `engine/scoring.ts:243`, `:610` | source-verified |

## Deterministic reconciliation (40 acres)

Per-mm energy: well `≈5.38¢`, surface `≈2.47¢`. A season at 100 mm costs `≈538¢` (well) or `≈247¢` (surface) in energy plus the right purchase (117,500¢ / 282,000¢) and winterisation (6,000¢). Stage weighting changes effective water, not energy. Yield value per weighted mm is not measurable from source.

## Findings

- **WI-03 (High):** the reset breaks the second-cycle allocation identity.
- **WI-08 (Low):** one extra year of validity.
- Not established: terminal-state completion of a 365-day run and one-seed profitability.
