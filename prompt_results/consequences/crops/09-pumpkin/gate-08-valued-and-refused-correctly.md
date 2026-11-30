# Gate 8 — Valued and refused correctly (pumpkin)

Every specialty/direct outlet consumes the same grade, holding and contract truth; no caller label upgrades a bruised or chilled lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Produce grade | Grade derived from persisted lot + profile | src/farmbench/engine/postharvest.ts#postharvestProduceGrade (source-verified) |
| Grade discounts | Canonical discount table per grade | src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS (source-verified) |
| Settled price | Single settled-price function for all outlets | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Settlement ticket | Ticket built from settled price, not caller label | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Contract gate | Contract-gated crops set enumerated | src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS (source-verified) |
| Fallback factor | Unsigned lots settle at 0.8 fallback | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Settlement mode | Mode helper distinguishes contract vs fallback | src/farmbench/engine/timing-curves.ts#contractSettlementMode (source-verified) |
| Contamination downgrade | Downgrade path for contaminated lots | src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade (source-verified) |
| Moisture dock | Moisture discount feeds ticket | src/farmbench/engine/harvest.ts#moistureDiscountCents (source-verified) |
| No mint | No caller-supplied price overrides persisted grade | MISSING — none found; correctly absent (source-verified) |

Verdict: **Pass** — one grade truth flows to every outlet; relabeling cannot upgrade a lot.
Evidence class: **source-verified**.
