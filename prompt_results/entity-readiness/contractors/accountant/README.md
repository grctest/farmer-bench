# Audit index — Accountant (paid specialist) (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Fee, lag, reply resolution and lender-artifact settlement are live; `tax.ts#applyTaxElection` is the exported election authority. Economic result: No profitability claim; advisory readiness remains partial.

**Core gap:** Discovery naming and ready-reply alerts remain open.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`.

Verdict after renewal: **Partially functional**. Core-gap summary: Discovery naming and ready-reply alerts remain open.

## Stages

- [Stage 1: Identity, service ID and discovery — Accountant (paid specialist)](stage-01-identity-service-id-and-discovery.md)
- [Stage 2: What it actually does versus what it only records — Accountant (paid specialist)](stage-02-what-it-actually-does-versus-what-it-only-records.md)
- [Stage 3: Best time to engage — Accountant (paid specialist)](stage-03-best-time-to-engage.md)
- [Stage 4: Worst time to engage and lag/window consequences — Accountant (paid specialist)](stage-04-worst-time-to-engage-and-lag-window-consequences.md)
- [Stage 5: Booking, lead time and capacity — Accountant (paid specialist)](stage-05-booking-lead-time-and-capacity.md)
- [Stage 6: Pricing and reputation — Accountant (paid specialist)](stage-06-pricing-and-reputation.md)
- [Stage 7: Service quality and gates — Accountant (paid specialist)](stage-07-service-quality-and-gates.md)
- [Stage 8: Cancellation, penalties and failure modes — Accountant (paid specialist)](stage-08-cancellation-penalties-and-failure-modes.md)
- [Stage 9: Interaction with fields, herds, machines and staff — Accountant (paid specialist)](stage-09-interaction-with-fields-herds-machines-and-staff.md)
- [Stage 10: Settlement, ledger and NAV — Accountant (paid specialist)](stage-10-settlement-ledger-and-nav.md)
- [Stage 11: Standing and reputation — Accountant (paid specialist)](stage-11-standing-and-reputation.md)
- [Stage 12: Profit and repeatability — Accountant (paid specialist)](stage-12-profit-and-repeatability.md)
- [Stage 13: Invariants, guard paths and 365-day durability — Accountant (paid specialist)](stage-13-invariants-guard-paths-and-365-day-durability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
