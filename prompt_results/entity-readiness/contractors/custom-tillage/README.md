# Audit index — Custom tillage (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Engine and tool labels agree; availability gating and Night +2/-3 are live. Economic result: No profitability claim; remaining gap is documentation-level peak-week drift.

**Core gap:** C-04 is documentation-only: `lat.md` still publishes peak week 6 while `contractor-capacity.ts#PEAK_WEEK.till = 5`.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`.

Verdict after renewal: **Partially functional**. Core-gap summary: C-04 is documentation-only: `lat.md` still publishes peak week 6 while `contractor-capacity.ts#PEAK_WEEK.till = 5`.

## Stages

- [Stage 1: Identity, service ID and discovery — Custom tillage](stage-01-identity-discovery.md)
- [Stage 2: Real field effect versus recorded-only — Custom tillage](stage-02-real-field-effect.md)
- [Stage 3: Seasonal capacity windows — Custom tillage](stage-03-seasonal-capacity.md)
- [Stage 4: Booking, lead time and capacity — Custom tillage](stage-04-booking-capacity.md)
- [Stage 5: Pricing, rate curves and reputation — Custom tillage](stage-05-pricing-reputation.md)
- [Stage 6: Quality of service and enabling-tool gates — Custom tillage](stage-06-enabling-gates.md)
- [Stage 7: Cancellation, penalties and failure modes — Custom tillage](stage-07-cancellation-failures.md)
- [Stage 8: Interaction with fields, herds, machines and staff — Custom tillage](stage-08-cross-domain.md)
- [Stage 9: Settlement and ledger/NAV — Custom tillage](stage-09-settlement-nav.md)
- [Stage 10: Standing and reputation consequences — Custom tillage](stage-10-standing.md)
- [Stage 11: Observation and the next enabling tool — Custom tillage](stage-11-observation.md)
- [Stage 12: Profit, invariants and repeatability — Custom tillage](stage-12-profit-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
