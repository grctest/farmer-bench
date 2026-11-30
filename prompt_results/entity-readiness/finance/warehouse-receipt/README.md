# Audit index — Warehouse receipt (renewed 2026-11-30)

**Overall verdict: Fully functional.** Technical support: A real receipt record gates collateral eligibility and pledge; release is payoff-gated with single settlement and NAV inventory bucket. Economic result: No entity economics evidence; no runtime provider run.

**Core gap:** WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`.

Verdict after renewal: **Fully functional**. Core-gap summary: WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium.

## Stages

- [Stage 1 — Identity and terms — warehouse receipt](stage-01-identity-and-terms.md)
- [Stage 2 — Eligibility and advance — warehouse receipt](stage-02-eligibility-and-advance.md)
- [Stage 3 — Pledge — warehouse receipt](stage-03-pledge.md)
- [Stage 4 — Sale guard — warehouse receipt](stage-04-sale-guard.md)
- [Stage 5 — Payoff and release — warehouse receipt](stage-05-payoff-and-release.md)
- [Stage 6 — Observation and alerts — warehouse receipt](stage-06-observation-and-alerts.md)
- [Stage 7 — Settlement, NAV and failure modes — warehouse receipt](stage-07-settlement-nav-failure-modes.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
