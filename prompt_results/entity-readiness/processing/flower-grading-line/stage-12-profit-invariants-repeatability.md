# Stage 12 — Profit, invariants and repeatability

States source-derived cost/revenue stack and what was not probed.

| Claim | Evidence | Class |
|---|---|---|
| Cost stack | line capital 350k¢, grading labour 30¢/min + energy (`postharvest.ts:81-91,444-451`), bouquet 1.8M¢ + 25¢/min (`value-added-processing.ts:146-158,659-666`) | source-verified |
| Revenue stack | florist haircuts a/b/c/cull (`grade-discounts.ts:61-64`), bouquet register 4200¢/kg (`value-added-processing.ts:157`) | source-verified |
| Repeatability | line/structure and lot quality persist across ticks; Night decay and capacity counters are bounded | source-verified |
| Guard paths | stage 11 table | source-verified |
| Fixed-seed 365-day reconciliation | **not performed** — no dispatcher authorized; economics **not verifiable** | not verified |

**Trace (source-only):** build line → grade/cool/bouquet → Night decay → sell → NAV. Technical support partial; line-specific profitability cannot be inferred from a reference script or one seed.
**Verdict:** NOT VERIFIABLE.
