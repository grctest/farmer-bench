# Stage 6 — Reserve failure

**Works (source-verified).** `auctionSale` detects a losing bid (`winning.priceCentsPerHead < reserve`) and returns `{sold:false, ..., settlement:null, reason:'RESERVE_NOT_MET'}` with all cash fields zero (`src/farmbench/engine/livestock-processing.ts:523-541`). The tool sees `!result.sold` at `src/farmbench/tools/livestock/registry-livestock-depth.ts:384`.

**Broken / missing (finding F-01, HIGH).** The unsold branch returns `{state, code:'AUCTION_UNSOLD', data:result}` (`:384-390`) — the **original state**, unchanged. There is no ledger entry for yardage/handling, no reputation change, no persisted `auction_unsold:<herdId>:<day>` marker and no herd movement. An agent running a below-reserve auction therefore records no real loss, exactly the seam the prompt flags. Unlike the sold branch (`:391-411+`), nothing mutates.

**Fix.** In the `!result.sold` branch: post a balanced loss entry debiting `losses` and crediting `cash` for the published yardage/handling cost (bounded by available cash), call `adjustReputation` for the failed outing with the buyer authority, append a movement/marker `auction_unsold:<herdId>:<day>`, and return the mutated state with a `lossCents` field in `data`. Keep the animal in the herd.

Grounding: `lat.md/livestock.md`, `lat.md/finance.md`, `lat.md/scoring.md#NAV and outcomes`.
