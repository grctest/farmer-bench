# Gate 8 — Valued and refused correctly (potato)

Every contract/specialty outlet consumes the same grade, blight and storability truth; no caller label upgrades a sample lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Produce grade | Grade from persisted lot | src/farmbench/engine/postharvest.ts#postharvestProduceGrade (source-verified) |
| Grade discounts | Canonical discount table | src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS (source-verified) |
| Settled price | Single price function | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Settlement ticket | Ticket from settled price | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Contract gate | Gated-crops enumeration | src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS (source-verified) |
| Fallback | Unsigned lots at 0.8 | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Mode helper | Contract vs fallback mode | src/farmbench/engine/timing-curves.ts#contractSettlementMode (source-verified) |
| Downgrade | Contamination downgrade live | src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade (source-verified) |
| Cure into price | Cure ladder feeds storability/grade | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (source-verified) |
| Gap: US grade matrix | No potato-explicit No.1/No.2/sample matrix found | MISSING — US grade refusal matrix (source-verified absence) |

Verdict: **Partial pass** — one truth everywhere; potato-explicit grade matrix is a gap.
Evidence class: **source-verified**.
