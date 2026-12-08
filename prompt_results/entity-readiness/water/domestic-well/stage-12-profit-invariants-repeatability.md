# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable (economics); Partially functional (invariants/guards).** Guard paths fail safely by source inspection; a second season's persistence and profitability need a run.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Annual reset | once per crop year, `usedMl = 0`, guarded by last-irrigation year | `engine/water-rights.ts:119-136` | source-verified |
| Expiry persists | right carries `expiresYearIndex`; expired → `NO_WATER_RIGHT`/`WATER_RIGHT_EXPIRED` | `engine/water-rights.ts:199`, `:1643` | source-verified |
| Burst persists | `burstUntilDay` + `burstCostPosted` on field; survives tick | `engine/water-rights.ts:1023`, `:1051` | source-verified |
| Drought persists | derived from persisted events each read | `engine/water-rights.ts:307` | source-verified |
| Guard: no right | `NO_WATER_RIGHT` non-destructive | `engine/water-rights.ts:678` | source-verified |
| Guard: exceeded limit | `WATER_RIGHT_EXCEEDED` | `engine/water-rights.ts:731` | source-verified |
| Guard: well capacity | `WELL_CAPACITY_EXCEEDED` | `engine/water-rights.ts:746` | source-verified |
| Guard: saturated soil | `SOIL_SATURATED` | `engine/water-rights.ts:690` | source-verified |
| Guard: active burst | `PIPE_BURST_ACTIVE` | `engine/water-rights.ts:1093` | source-verified |
| Invariants | `assertStateInvariants` / water invariants at state boundaries | `engine/state/invariants.ts`; `engine/state/invariants-foundation.ts:878` | source-verified |
| Scoring includes assets | water-right capital added to NAV | `engine/scoring.ts:243`, `:610` | source-verified |

## Deterministic reconciliation (40 acres, 1 year)

Outflow: purchase 117,500¢ + energy (25 ML × 1.8/0.65 × 12 ≈ 831¢) + winterisation 6,000¢ = 124,331¢ (≈ $1,243), before optional frost nights (18,000¢ each) and any burst (65,000¢). Inflow depends on yield gained per mm, which is not measurable from source. Right residual on NAV: 400¢ pre-haircut, 280¢ as scored (`waterRights: 0.7`, `scoring.ts:812`).

## Findings

- **DW-06 (Low):** right validity spills one year past nominal expiry.
- **DW-02 (High):** same-year re-purchase resets usage, breaking the "second cycle" economic identity.
- Not established: that a fixed-seed 365-day run reaches terminal state without harness faults, and that the well is profitable on one seed. Both require a runtime probe.
