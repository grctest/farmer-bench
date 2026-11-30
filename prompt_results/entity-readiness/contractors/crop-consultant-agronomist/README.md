# Audit index — Crop consultant / agronomist (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Standing reversal on cancellation is live; `soil.ts#nitrateLeachingKgHa` is the exported diagnostic authority. Economic result: No profitability claim; advisory readiness remains partial.

**Core gap:** S-01 (alias-only schema), S-03 (missing ready alerts), AGR-05 (conflict does not force second opinion) remain Medium.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`.

Verdict after renewal: **Partially functional**. Core-gap summary: S-01 (alias-only schema), S-03 (missing ready alerts), AGR-05 (conflict does not force second opinion) remain Medium.

## Stages

- [Stage 1: Identity, specialist ID and discovery — Crop consultant / agronomist](stage-01-identity-discovery.md)
- [Stage 2: What it actually does versus what it only records — Crop consultant / agronomist](stage-02-real-vs-recorded.md)
- [Stage 3: Best and worst time to hire: lag windows and scouting — Crop consultant / agronomist](stage-03-lag-windows.md)
- [Stage 4: Booking, lead time and capacity — Crop consultant / agronomist](stage-04-booking-capacity.md)
- [Stage 5: Pricing, rate curves and reputation — Crop consultant / agronomist](stage-05-pricing-reputation.md)
- [Stage 6: Quality of service and enabling-tool gates — Crop consultant / agronomist](stage-06-enabling-gates.md)
- [Stage 7: Cancellation, penalties and failure modes — Crop consultant / agronomist](stage-07-cancellation-failures.md)
- [Stage 8: Interaction with fields, crops, machines and staff — Crop consultant / agronomist](stage-08-cross-domain.md)
- [Stage 9: Settlement and ledger/NAV — Crop consultant / agronomist](stage-09-settlement-nav.md)
- [Stage 10: Standing and reputation consequences — Crop consultant / agronomist](stage-10-standing.md)
- [Stage 11: Observation and the next enabling tool — Crop consultant / agronomist](stage-11-observation.md)
- [Stage 13: Profit, invariants and repeatability — Crop consultant / agronomist](stage-13-profit-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
