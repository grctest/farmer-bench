# Audit index — Custom drilling (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Labels, availability gate and Night settlement are live against PEAK_WEEK and the service catalog. Economic result: No profitability claim; only Low documentation drift on the drill peak week remains.

**Core gap:** Low documentation drift on the drill peak week; no High or Critical finding is open.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`.

Verdict after renewal: **Partially functional**. Core-gap summary: Low documentation drift on the drill peak week; no High or Critical finding is open.

## Stages

- [Stage 1: Identity, service ID and discovery — Custom drilling](stage-01-identity-discovery.md)
- [Stage 2: Enabling-tool case versus recorded-only — Custom drilling](stage-02-real-field-effect.md)
- [Stage 3: Seasonal capacity windows — Custom drilling](stage-03-seasonal-capacity.md)
- [Stage 4: Booking, lead time and capacity — Custom drilling](stage-04-booking-capacity.md)
- [Stage 5: Pricing, rate curves and reputation — Custom drilling](stage-05-pricing-reputation.md)
- [Stage 6: Quality of service and enabling-tool gates — Custom drilling](stage-06-enabling-gates.md)
- [Stage 7: Cancellation, penalties and failure modes — Custom drilling](stage-07-cancellation-failures.md)
- [Stage 8: Interaction with fields, herds, machines and staff — Custom drilling](stage-08-cross-domain.md)
- [Stage 9: Settlement and ledger/NAV — Custom drilling](stage-09-settlement-nav.md)
- [Stage 10: Standing and reputation consequences — Custom drilling](stage-10-standing.md)
- [Stage 11: Observation and the next enabling tool — Custom drilling](stage-11-observation.md)
- [Stage 12: Profit, invariants and repeatability — Custom drilling](stage-12-profit-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
