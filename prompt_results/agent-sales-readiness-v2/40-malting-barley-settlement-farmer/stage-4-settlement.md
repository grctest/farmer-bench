# Stage 4 — Settlement

**Works (source-verified).** `maltingBarleySettlementCents(input)` (`src/farmbench/engine/specialty-contracts.ts:479`) is the shared pricer with two live callers: `markets-specialty.ts:1541` (specialty settlement tool) and `logistics.ts:1690` (delivery/logistics path). The in-spec branch adds `MALTING_PREMIUM_CENTS_PER_BU`, the out-of-spec branch subtracts `MALTING_FEED_DISCOUNT_CENTS_PER_BU` (`:1524-1528`), and the resulting cash/receivable is posted through the shared sale writer. Caller-supplied feed/malting price arguments are pushed into `ignoredArgs` (`:1510-1523`), so the agent cannot override the engine quote.

The settlement reads the persisted harvest report from `crop-completion.ts:1816-1823` rather than recomputing quality at sale time (`markets-specialty.ts:1423-1468`), which is the intended indirection: nitrogen/timing decisions made earlier in the season decide the spec and therefore the price.

**Broken / missing.** No settlement defect; the "flat price ignoring protein/moisture/germination" suspicion is **resolved** by the caller chain and persisted-report read.

**Fix.** None in settlement.

Grounding: `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/finance.md`.
