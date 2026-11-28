# Stage 8 — Settlement and evidence

**What is proven.** The cash chain is source-verified end to end: `sellSpotLot` posts the engine price (`market-channels.ts:958-970`), labour debits `labor`/credits `cash` (`:972-998`), standing is persisted (`:999-1014`), and the day's counter bounds further sales (`:700-727`). Runtime at seed 1 proved the tools and catalog reads are live (`get_market_channels`, `get_market_standing`) and that an over-capacity/no-inventory attempt does not post cash.

**What is missing (committed-artifact).** `docs/reference/scripted-year-baseline.json` has 12 seed-1 scenarios and none sells through `direct_csa`, `food_hub` or any direct channel; `src/farmbench/runner/scripted.ts` never calls `sell_direct`. There is therefore no committed artifact showing `cash delta = settled premium − directLabourCostCents` or an observed over-capacity/certification rejection.

**Verdict on cosmetic vs real.** Not cosmetic: cash, labour and standing all mutate through the dispatcher. The gap is reference evidence and the provisional calibration.

**Fix (F-01).** Add `direct_channel_sale`: sell into `direct_csa`, assert `cash` delta equals gross less `directLabourCostCents`, attempt an over-capacity second sale and assert `CAPACITY_EXCEEDED`, and attempt `food_hub` without certification and assert `CERTIFICATION_REQUIRED` naming `apply_certification`.

Grounding: `lat.md/scoring.md`, `lat.md/cli-and-operations.md` (reference year), `lat.md/marketing-channels.md#Direct channels`.
