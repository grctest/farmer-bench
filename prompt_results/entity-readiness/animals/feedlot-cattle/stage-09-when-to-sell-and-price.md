# Stage 9 — Sale and price

Verdict: works. Evidence: source-verified.

`livestockSaleGate:274-411` gates shipment on standstill, quarantine, withdrawal, disease and market readiness; `cullClassForHerd:1400-1423` returns `ready`/`not_ready` for feedlot from weight share (≥70% of 650 kg) and health. `processorDeliveryAcceptance:738-781` pays by graded lb using state-derived grade; a lower grade or active withdrawal reduces or blocks price. No caller can override weight, grade or price, and settlement posts cash once via `postLedgerEntry`.

No seeded cash comparison was run (FF-F5); higher-grade economics are source-derived from `grade-discounts.ts`.
