# Stage 8 — Profit, invariants and repeatability

**Verdict: Not verifiable (source-only).** Evidence: source-verified for structure; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Standing survives tick/year | `src/farmbench/engine/community.ts:461-484`; `state/invariants.ts` | source-verified |
| NAV standing line | `src/farmbench/engine/scoring.ts:400-422` | source-verified |
| 365-day clock | `src/farmbench/core/calendar.ts` | source-verified |

## Complete trace

- Source supports persisted standing and advisory risk effects; second season starts from stored state.
- No fixed-seed 365-day run executed (no authorization): terminal reachability and economic viability unproven.

## §3 specific checks

- Technical support: partial. Economic viability: not established.

## Findings raised here

- CR-01 (Medium), NB-03 (Low).
