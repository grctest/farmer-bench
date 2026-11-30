# Audit index — Farm lender (credit relationship) (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Covenant, package, lien, guarantee and standing mechanics are live and code-driven. Economic result: No profitability claim; full terms depend on a paid accountant artifact.

**Core gap:** Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`.

Verdict after renewal: **Partially functional**. Core-gap summary: Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority.

## Stages

- [Stage 1: Identity, service ID and discovery — Farm lender (credit relationship)](stage-01-identity-service-id-and-discovery.md)
- [Stage 2: What it actually does versus what it only records — Farm lender (credit relationship)](stage-02-what-it-actually-does-versus-what-it-only-records.md)
- [Stage 3: Best time to engage — Farm lender (credit relationship)](stage-03-best-time-to-engage.md)
- [Stage 4: Worst time to engage and lag/window consequences — Farm lender (credit relationship)](stage-04-worst-time-to-engage-and-lag-window-consequences.md)
- [Stage 5: Booking, lead time and capacity — Farm lender (credit relationship)](stage-05-booking-lead-time-and-capacity.md)
- [Stage 6: Pricing and reputation — Farm lender (credit relationship)](stage-06-pricing-and-reputation.md)
- [Stage 7: Service quality and gates — Farm lender (credit relationship)](stage-07-service-quality-and-gates.md)
- [Stage 8: Cancellation, penalties and failure modes — Farm lender (credit relationship)](stage-08-cancellation-penalties-and-failure-modes.md)
- [Stage 9: Interaction with fields, herds, machines and staff — Farm lender (credit relationship)](stage-09-interaction-with-fields-herds-machines-and-staff.md)
- [Stage 10: Settlement, ledger and NAV — Farm lender (credit relationship)](stage-10-settlement-ledger-and-nav.md)
- [Stage 11: Standing and reputation — Farm lender (credit relationship)](stage-11-standing-and-reputation.md)
- [Stage 12: Profit and repeatability — Farm lender (credit relationship)](stage-12-profit-and-repeatability.md)
- [Stage 13: Invariants, guard paths and 365-day durability — Farm lender (credit relationship)](stage-13-invariants-guard-paths-and-365-day-durability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
