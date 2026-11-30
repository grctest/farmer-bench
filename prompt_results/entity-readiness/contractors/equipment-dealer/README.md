# Audit index — Equipment dealer (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: `quote.ts#equipmentDealerQuote` exists; `get_advice(topic=equipment)` persists a recommendation consumed via `buy_machine`. Economic result: No profitability claim; the dealer quote helper has no live caller.

**Core gap:** M-1 (`equipmentDealerQuote` has no live caller) remains Medium.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`.

Verdict after renewal: **Partially functional**. Core-gap summary: M-1 (`equipmentDealerQuote` has no live caller) remains Medium.

## Stages

- [Stage 1: Identity, service id and discovery](stage-1-identity-service-id-discovery.md)
- [Stage 10: Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md)
- [Stage 11: Standing and reputation](stage-11-standing-and-reputation.md)
- [Stage 12: Profit and repeatability](stage-12-profit-and-repeatability.md)
- [Stage 13: Invariants and 365-day durability](stage-13-invariants-and-365-day-durability.md)
- [Stage 2: Effective action versus record](stage-2-effective-action-vs-record.md)
- [Stage 3: Best time to engage](stage-3-best-time-to-engage.md)
- [Stage 4: Worst time to engage and lead-time consequences](stage-4-worst-time-and-lead-time.md)
- [Stage 5: Booking, lead time and capacity](stage-5-booking-lead-time-capacity.md)
- [Stage 6: Pricing and reputation](stage-6-pricing-and-reputation.md)
- [Stage 7: Service quality and gates](stage-7-service-quality-and-gates.md)
- [Stage 8: Cancellation and failures](stage-8-cancellation-and-failures.md)
- [Stage 9: Interaction with fields, herds, machines and staff](stage-9-interaction-with-farm-systems.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
