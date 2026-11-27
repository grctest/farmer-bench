# Stage 3 — Fee debit

**Question:** does `requestConsultation` charge the documented fee as a real cash outlay?

**Source-verified — yes.** `src/farmbench/engine/consultation.ts#requestConsultation` (lines 295-504) resolves the specialist, computes `feeCents = max(1, round(specialist.costCents × feeMultiplier))` (line 397), where a vet's `feeMultiplier` comes from persisted reputation (`reputationServiceFeeMultiplier(getReputationScore(...))`), never a caller argument. It rejects `INSUFFICIENT_FUNDS` when cash is short (line 401), then posts a ledger entry at lines 441-457: `professional_fees` debit / `cash` credit, and resets `state.finance.cashCents = accountBalanceCents(ledger, 'cash')` (line 463). The return publishes the actual `costCents`.

`briefQuality` (lines 421-423) rewards a longer brief only up to published accuracy, so detail cannot buy an omniscient answer. Booking also adjusts counterparty reputation for vet/agronomist/nutritionist (lines 466-498), another real state mutation.

**Verdict:** functional. No finding. **Note:** a fee is charged even for a reply that later resolves to `seek_second_opinion`; that is the designed paid-risk model, not a defect.
