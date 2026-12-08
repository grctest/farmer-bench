# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable (economics); Partially functional (invariants/guards).**

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Annual reset | once per year | `engine/water-rights.ts:119-136` | source-verified |
| Expiry | persisted, `<` check | `engine/water-rights.ts:199`, `:1643` | source-verified |
| Burst history | field stamp + posted marker | `engine/water-rights.ts:1023`, `:1051` | source-verified |
| Drought | persisted events | `engine/water-rights.ts:307` | source-verified |
| Guards | no-right/limit/capacity/soil/burst non-destructive | `engine/water-rights.ts:678`, `:731`, `:746`, `:690`, `:1093` | source-verified |
| Invariants | state-boundary water invariants | `engine/state/invariants-foundation.ts:878` | source-verified |
| Scoring | water-right capital in NAV | `engine/scoring.ts:243`, `:610` | source-verified |

## Deterministic reconciliation

Every purchase and rejection path is deterministic from source (price, cash gate, codes). What cannot be established from source: that a second season persists expiry/drought/burst identically (needs a run) and that a right is profitable on one seed.

## Findings

- **WA-02 (High):** the reset breaks the second-cycle allocation identity.
- **WA-06 (Low -> Medium):** one extra year of validity.
- Not established: terminal-state completion and one-seed profitability.
