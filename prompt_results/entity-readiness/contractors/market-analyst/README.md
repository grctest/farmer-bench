# Audit index — Market analyst (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: SourceId alias, rejection codes, zero-cost cash gate, idempotency, Night delivery and persisted delivered signal are live. Economic result: No profitability claim; advice cannot change any settlement.

**Core gap:** MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`.

Verdict after renewal: **Partially functional**. Core-gap summary: MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High.

## Stages

- [Stage 1: Identity, service id and discovery](stage-01-identity-discovery.md)
- [Stage 2: What it actually does versus what it records](stage-02-does-vs-records.md)
- [Stage 3: Best time to engage](stage-03-best-time.md)
- [Stage 4: Worst time to engage and lag consequences](stage-04-worst-time-lag.md)
- [Stage 5: Booking, lead time and capacity](stage-05-booking-capacity.md)
- [Stage 6: Pricing and reputation](stage-06-pricing-reputation.md)
- [Stage 7: Service quality and gates](stage-07-quality-gates.md)
- [Stage 8: Cancellation and failures](stage-08-cancellation-failures.md)
- [Stage 9: Interaction with fields, herds, machines and staff](stage-09-interactions.md)
- [Stage 10: Settlement, ledger and NAV](stage-10-settlement-nav.md)
- [Stage 11: Standing and reputation](stage-11-standing-reputation.md)
- [Stage 12: Profit and repeatability](stage-12-profit-repeatability.md)
- [Stage 13: Invariants and 365-day durability](stage-13-invariants-durability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
