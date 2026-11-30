# Gate 8 — Valued and refused correctly (barley)

Every malting/feed outlet consumes the same protein, moisture, germination and DON truth; no caller label upgrades a feed lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Malting gate | Single protein/grade gate | src/farmbench/engine/crop-quality.ts#maltingBarleyQuality (source-verified) |
| Protein source | Single N→protein function | src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen (source-verified) |
| Grade discounts | Canonical discount table | src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS (source-verified) |
| Settled price | Single price function | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Settlement ticket | Ticket from settled price | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| DON gate | Adjusted risk feeds refusal | src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk (source-verified) |
| Moisture dock | Moisture discount feeds ticket | src/farmbench/engine/harvest.ts#moistureDiscountCents (source-verified) |
| Germination input | Decay helper exists | src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days (source-verified) |
| Fallback | Unsigned malting at 0.8 | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Gap: lot-level DON refusal | No barley-explicit DON refusal matrix found | MISSING — barley DON refusal matrix (source-verified absence) |

Verdict: **Partial pass** — one truth everywhere; barley-explicit DON refusal matrix is a gap.
Evidence class: **source-verified**.
