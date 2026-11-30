# Audit index — Food-safety residue lab (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Sale gates, observation, settlement and the withdrawal clock have live callers at every outlet. Economic result: No profitability claim; only Low documentation drift remains.

**Core gap:** No High or Critical finding remains open; only Low drift.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`.

Verdict after renewal: **Partially functional**. Core-gap summary: No High or Critical finding remains open; only Low drift.

## Stages

- [Stage 1: Identity, service ID and discovery](stage-1-identity-discovery.md)
- [Stage 10: Settlement, ledger and NAV](stage-10-settlement-nav.md)
- [Stage 11: Standing and reputation](stage-11-standing-reputation.md)
- [Stage 12: Profit and repeatability](stage-12-profit-repeatability.md)
- [Stage 13: Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md)
- [Stage 2: What it actually does versus what it only records](stage-2-effect-vs-record.md)
- [Stage 3: Best time to engage (withdrawal windows)](stage-3-best-time.md)
- [Stage 4: Worst time to engage and failure consequences](stage-4-worst-time.md)
- [Stage 5: Booking, idempotency and capacity](stage-5-booking-capacity.md)
- [Stage 6: Pricing and reputation](stage-6-pricing-reputation.md)
- [Stage 7: Service quality and gates](stage-7-quality-gates.md)
- [Stage 8: Cancellation, penalties and failure modes](stage-8-cancellation-failure.md)
- [Stage 9: Interaction with fields, herds, machines and staff](stage-9-interactions.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
