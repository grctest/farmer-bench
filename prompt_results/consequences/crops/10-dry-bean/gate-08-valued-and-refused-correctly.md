# Gate 8 — Valued and refused correctly (dry bean)

Every elevator/coop/food-hub outlet consumes the same moisture, grade and safety truth; no caller label upgrades a sample lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Grade discounts | Canonical discount table per grade | src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS (source-verified) |
| Settled price | Single price function for all outlets | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Settlement ticket | Ticket from settled price | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| DON risk gate | Adjusted mycotoxin risk feeds grade | src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk (source-verified) |
| Mycotoxin index | Wet/warm lot risk index | src/farmbench/engine/drying.ts#mycotoxinRiskIndex (source-verified) |
| Heat damage gate | Overheat share enters grade/price | src/farmbench/engine/drying.ts#cropHeatDamageShare (source-verified) |
| Moisture dock | Moisture discount feeds ticket | src/farmbench/engine/harvest.ts#moistureDiscountCents (source-verified) |
| Contract fallback | Fallback factor for unsigned lots | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Contamination downgrade | Downgrade path live | src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade (source-verified) |
| Gap: bean refusal table | No bean-explicit splits/FM refusal matrix found | MISSING — bean splits/FM refusal table (source-verified absence) |

Verdict: **Partial pass** — one price truth everywhere; bean-explicit refusal table is a gap.
Evidence class: **source-verified**.
