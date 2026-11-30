# Audit index — `hauling` (Custom grain haul) (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Booked hires are honestly recorded-only; productless immediate hires now refuse with `ENABLING_TOOL_REQUIRED`. Economic result: No profitability claim; an immediate haul with a lot still moves grain outside the slot-checked delivery gates.

**Core gap:** HL-01 (immediate haul moves grain while labelled recorded-only) remains High.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`.

Verdict after renewal: **Partially functional**. Core-gap summary: HL-01 (immediate haul moves grain while labelled recorded-only) remains High.

## Stages

- [Stage 1: Identity, service ID and discovery](stage-1.md)
- [Stage 10: Standing and reputation consequences](stage-10.md)
- [Stage 11: Observation and the next enabling tool](stage-11.md)
- [Stage 12: Profit, invariants and repeatability](stage-12.md)
- [Stage 2: What it actually does versus what it only records](stage-2.md)
- [Stage 3: Best and worst time to hire: seasonal capacity windows](stage-3.md)
- [Stage 4: Booking, lead time and capacity](stage-4.md)
- [Stage 5: Pricing, rate curves and reputation](stage-5.md)
- [Stage 6: Quality of service and enabling-tool gates](stage-6.md)
- [Stage 7: Cancellation, penalties and failure modes](stage-7.md)
- [Stage 8: Interaction with fields, herds, machines and staff](stage-8.md)
- [Stage 9: Settlement and ledger/NAV](stage-9.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
