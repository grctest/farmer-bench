# Audit index — `trucking` custom hire (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Service exposed once, capacity-gated; test-weight authority published for received payloads. Economic result: No profitability claim; the per-load distance charge can double-charge with two trucks.

**Core gap:** dist-fuel (full one-way distance per load) remains Medium; no High finding is open.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`.

Verdict after renewal: **Partially functional**. Core-gap summary: dist-fuel (full one-way distance per load) remains Medium; no High finding is open.

## Stages

- [Stage 1: Identity, service ID and discovery — `trucking` custom hire](stage-1.md)
- [Stage 10: Standing and reputation consequences — `trucking` custom hire](stage-10.md)
- [Stage 11: Observation and the next enabling tool — `trucking` custom hire](stage-11.md)
- [Stage 12: Profit, invariants and repeatability — `trucking` custom hire](stage-12.md)
- [Stage 2: Real effect versus recorded-only — `trucking` custom hire](stage-2.md)
- [Stage 3: Seasonal capacity windows — `trucking` custom hire](stage-3.md)
- [Stage 4: Booking, lead time and capacity — `trucking` custom hire](stage-4.md)
- [Stage 5: Pricing, rate curves and reputation — `trucking` custom hire](stage-5.md)
- [Stage 6: Quality of service and enabling-tool gates — `trucking` custom hire](stage-6.md)
- [Stage 7: Cancellation, penalties and failure modes — `trucking` custom hire](stage-7.md)
- [Stage 8: Interaction with fields, herds, machines and staff — `trucking` custom hire](stage-8.md)
- [Stage 9: Settlement and ledger/NAV — `trucking` custom hire](stage-9.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
