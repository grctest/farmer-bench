# Stage 6 — Sale (mite seasonality)

**Intent.** Does a condemned/held lot block sale while clean honey settles to cash?

**Source-verified chain.** `registry-apiary-harvest.ts#honeyTradeBlocked:36` returns `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE` for `honey_extracted` when `apiarySaleBlocked` holds; it is called by `tools/livestock/apiary.ts:33`, `registry-livestock-sales.ts:420` and `registry-livestock.ts:2143`, so no outlet launders a held lot. Harvest refuses withdrawal colonies (`:83-105`) and stamps `lotHoldUntilTick` (`:254-260, 345-347`). Clean honey is graded by `honeyGrade`/`apiaryStorageQuality` and priced by `gradeMultiplier` with `buyerChannelGate` (`registry-livestock-sales.ts:877`); `BUYER_BAND_PREMIUM_PCT` (`apiary-quality.ts:423`) keeps gate and sale consistent.

**Verdict:** sale gating is real across all paths; forced-treatment residue permanently blocks the lot unless cleared. No finding at this stage.
