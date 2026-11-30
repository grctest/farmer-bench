# Audit index — Beekeeper pollination contract (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Offers, acceptance, colony seams and Night settlement re-verified live. Economic result: No profitability claim; the fee is not posted at acceptance.

**Core gap:** No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`.

Verdict after renewal: **Partially functional**. Core-gap summary: No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer.

## Stages

- [Stage 1: Identity, service ID and discovery — Beekeeper pollination contract](stage-01-identity-service-id-and-discovery.md)
- [Stage 2: What it actually does versus what it only records — Beekeeper pollination contract](stage-02-what-it-actually-does-versus-what-it-only-records.md)
- [Stage 3: Best time to engage — Beekeeper pollination contract](stage-03-best-time-to-engage.md)
- [Stage 4: Worst time to engage and lag/window consequences — Beekeeper pollination contract](stage-04-worst-time-to-engage-and-lag-window-consequences.md)
- [Stage 5: Booking, lead time and capacity — Beekeeper pollination contract](stage-05-booking-lead-time-and-capacity.md)
- [Stage 6: Pricing and reputation — Beekeeper pollination contract](stage-06-pricing-and-reputation.md)
- [Stage 7: Service quality and gates — Beekeeper pollination contract](stage-07-service-quality-and-gates.md)
- [Stage 8: Cancellation, penalties and failure modes — Beekeeper pollination contract](stage-08-cancellation-penalties-and-failure-modes.md)
- [Stage 9: Interaction with fields, herds, machines and staff — Beekeeper pollination contract](stage-09-interaction-with-fields-herds-machines-and-staff.md)
- [Stage 10: Settlement, ledger and NAV — Beekeeper pollination contract](stage-10-settlement-ledger-and-nav.md)
- [Stage 11: Standing and reputation — Beekeeper pollination contract](stage-11-standing-and-reputation.md)
- [Stage 12: Profit and repeatability — Beekeeper pollination contract](stage-12-profit-and-repeatability.md)
- [Stage 13: Invariants, guard paths and 365-day durability — Beekeeper pollination contract](stage-13-invariants-guard-paths-and-365-day-durability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
