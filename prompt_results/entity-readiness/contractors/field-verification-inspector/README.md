# Audit index — Field verification inspector (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Eight check kinds, effect-data comparison, rework and clean-audit credit are live and durable. Economic result: No profitability claim; the standalone audit work order bypasses capacity.

**Core gap:** `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`.

Verdict after renewal: **Partially functional**. Core-gap summary: `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds.

## Stages

- [Stage 1: Identity, service ID and discovery — Field verification inspector](stage-01-identity-service-id-and-discovery.md)
- [Stage 2: What it actually does versus what it only records — Field verification inspector](stage-02-what-it-actually-does-versus-what-it-only-records.md)
- [Stage 3: Best time to engage — Field verification inspector](stage-03-best-time-to-engage.md)
- [Stage 4: Worst time to engage and lag/window consequences — Field verification inspector](stage-04-worst-time-to-engage-and-lag-window-consequences.md)
- [Stage 5: Booking, lead time and capacity — Field verification inspector](stage-05-booking-lead-time-and-capacity.md)
- [Stage 6: Pricing and reputation — Field verification inspector](stage-06-pricing-and-reputation.md)
- [Stage 7: Service quality and gates — Field verification inspector](stage-07-service-quality-and-gates.md)
- [Stage 8: Cancellation, penalties and failure modes — Field verification inspector](stage-08-cancellation-penalties-and-failure-modes.md)
- [Stage 9: Interaction with fields, herds, machines and staff — Field verification inspector](stage-09-interaction-with-fields-herds-machines-and-staff.md)
- [Stage 10: Settlement, ledger and NAV — Field verification inspector](stage-10-settlement-ledger-and-nav.md)
- [Stage 11: Standing and reputation — Field verification inspector](stage-11-standing-and-reputation.md)
- [Stage 12: Profit and repeatability — Field verification inspector](stage-12-profit-and-repeatability.md)
- [Stage 13: Invariants, guard paths and 365-day durability — Field verification inspector](stage-13-invariants-guard-paths-and-365-day-durability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
