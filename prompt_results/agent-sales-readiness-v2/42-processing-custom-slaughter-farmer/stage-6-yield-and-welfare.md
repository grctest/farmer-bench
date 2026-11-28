# Stage 6 — Yield and welfare

**Works (source-verified).** `send_to_processing` derives dressed payout from live weight and persisted herd state:

- `weightLb = avgWeightKg × 2.20462`, with dressing shares 62% feedlot / 74% swine / 72% broiler and species-specific prices (`src/farmbench/tools/registry/markets.ts:1235-1265`).
- Carcass grade is derived from the persisted pen (`beefCarcassGradeForHerd`, `:1238-1239`), and a caller `grade` argument is ignored (`:1285-1287`).
- `processorDeliveryAcceptance` uses `herdWelfare(state, herd).score` (`markets.ts:1288-1303`), and `processorTransportSettlement` applies a transport/welfare multiplier (`:1319+`), so welfare changes the booked receivable.
- `processorStanding` (`getBuyerStanding(state, COUNTERPARTY.processor)`, `:1268-1271`) gates/prices the payout.

**Broken / missing (finding F-03, LOW).** The dressing shares are inline literals at `markets.ts:1243-1257`. They are real (they change `amountCents` on the scheduled receivable) but cannot be calibrated or read from one authority, and the quote path may drift from the sale path.

**Fix.** Publish a `PROCESSOR_DRESSING_SHARE` register in `engine/livestock-processing.ts` and read it from both `markets.ts` and the quote helper.

Grounding: `lat.md/livestock.md` (dressing yields, welfare at processing), `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.
