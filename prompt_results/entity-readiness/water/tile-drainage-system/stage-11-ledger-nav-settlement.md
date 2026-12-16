# Stage 11 — Ledger, NAV and settlement (tile drainage)

Verdict: **Partially functional** [source-verified].

- Install, repair and maintenance post through the balanced ledger; a denied install posts nothing.
- **TD-01 (High)**: installed tile capital is not counted in NAV (`src/farmbench/engine/scoring.ts#computeNav` has no tile bucket), so a 95,000¢/acre investment disappears from net worth.
- Trace: `field-work.ts#install_tile`, `scoring.ts#computeNav`.
