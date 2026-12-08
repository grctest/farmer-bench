# Findings and fixes (buyer reputation)

## F-27-1 (High) Buyer-default blacklist is unreachable

- **Evidence class:** source-verified + committed-artifact.
- **Where:** `src/farmbench/engine/marketing-contracts.ts:836-838` (reads `buyerDefaultKey` from applications), `:941-948` (only writer of `blacklistedBuyers`), `:151-153` (`buyerDefaultKey` definition), `:301-313` (clear on appeal); `lat.md/marketing-channels.md:37`.
- **Why it matters:** the advertised mechanic "defaults blacklist buyers" cannot occur. No workflow writes the `buyer_default:<contractId>` marker, so the haircut/blacklist branch never fires. A buyer who fails to pay is not blacklisted, so the sale surface never removes them for nonpayment.
- **Fix:** write `buyerDefaultKey(contract.id)` when a deferred-pay contract's payment date passes without funds (or add an explicit buyer-default tool), and keep the appeal path (`appeal_contract_default`, `registry.ts:335`) clearing it. Alternatively blacklist directly in `recordDefaultReputation` on a contract default.
- **Regression scenarios:** positive — a due deferred-pay receivable with no buyer funds triggers the 50% haircut, a `BUYER_DEFAULT` notice, `blacklistedBuyers` containing the buyer, and `BUYER_SUSPENDED` on its next sale; negative — a funded receivable settles at par and leaves the buyer unblacklisted.
- **Re-verified:** `marketing-contracts.ts:836-838` (marker read), `:941-948` (only `blacklistedBuyers` writer), `:151-153` (key), `:309-321` (clear via appeal); repo-wide grep for `buyerDefaultKey` finds only the definition, the read and the clear - no writer; `lat.md/marketing-channels.md:37` still says no public workflow writes the marker (source-verified + committed-artifact).
- **Fix assessment:** valid as written, with one addition: whatever writes the marker must also ensure the `blacklistedBuyers` entry matches the standing key that `buyerStandingBlock` resolves (`buyer-standing.ts:32-54,137-141`), otherwise the buyer is recorded as blacklisted but not blocked. Note the "default" branch does not actually fail to pay - it posts `receivable - 50%` to cash immediately (`:839-870`), so even with the marker the buyer's nonpayment is modelled as an automatic half-payment, not a collection failure.

## F-27-2 (Medium) One default does not blacklist; `recordDefaultReputation` only lowers the score

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/reputation.ts:266-278`, band thresholds `:99-106`.
- **Why it matters:** from neutral 50 a default yields 20–25 (`watch`), still allowed to trade. Blacklisting requires score < 15, i.e. two or more hits. The documented "defaults blacklist buyers" behaviour is materially weaker than advertised.
- **Fix:** either apply an explicit blacklist flag on contract default, or document the multi-hit band rule and expose `defaults` as the trigger (e.g. blacklist at `defaults >= 2`).
- **Regression scenarios:** positive — a second default crosses into `blacklisted` and blocks sale; negative — a single default leaves the buyer in `watch` and sellable (if that is intended).
- **Re-verified:** `reputation.ts:266-278` (one hit of 25 or 30), `:99-106` (blacklisted below 15), `buyer-standing.ts:115-144` (band-derived `blacklisted`). Neutral 50 minus one hit is 20-25 = `watch`; two hits reach below 15 (source-verified).
- **Fix assessment:** needs improvement. "Blacklist at `defaults >= 2`" collides with F-27-4: seller shortfalls currently increment the *buyer's* `defaults`, so two seller shortfalls would blacklist an innocent buyer. Land F-27-4 first (or gate on a buyer-only counter) before tightening the band rule. Regression scenarios as written, plus: a seller shortfall never advances the buyer toward blacklist.

## F-27-3 (Medium) `buyerChannelGate` is honey-only, not the blacklist seam

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/apiary-quality.ts:963-993`; sole caller `src/farmbench/tools/livestock/registry-livestock-sales.ts:1004`.
- **Why it matters:** the prompt treats `buyerChannelGate` as the general "blacklisted buyer removed from dispatcher" gate. It only gates honey and reads an apiary band, not general counterparty blacklist. Auditors could wrongly conclude blacklist enforcement is centralized here.
- **Fix:** document that `buyerStandingBlock` (`buyer-standing.ts:148`) is the general gate and `buyerChannelGate` is the honey capacity gate; no code change required if that is intended.
- **Regression scenarios:** positive — a blacklisted elevator is blocked at `sell_spot` by `buyerStandingBlock`; negative — honey with a suspended apiary band is blocked by `buyerChannelGate` regardless of general counterparty score.
- **Re-verified:** `apiary-quality.ts:963-993` (pure capacity/band gate), sole caller `registry-livestock-sales.ts:1004`, general block `buyer-standing.ts:148-155` (source-verified).
- **Fix assessment:** valid as written (documentation-only). No code change is warranted as long as the honey band and the general counterparty blacklist stay deliberately separate.

## F-27-4 (Low) Seller shortfall is recorded as a buyer default

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-contracts.ts:1334-1368`.
- **Why it matters:** when the farm under-delivers, the code reduces the buyer's standing and calls `recordDefaultReputation(next, contract.buyer, ...)` with reason `'forward contract defaulted'`. The buyer is penalised and its `defaults` counter increments for the seller's failure, polluting buyer reputation.
- **Fix:** apply the standing hit to the seller's own counterparty record (or a neutral `seller_shortfall` reason) and do not increment the buyer's `defaults`.
- **Regression scenarios:** positive — a seller shortfall lowers the farm's standing, not the buyer's; negative — a genuine buyer nonpayment still hits the buyer.
- **Re-verified:** `marketing-contracts.ts:1334-1368` - the comment at `:1335-1336` says a shortfall "is not evidence that the buyer defaulted", yet `:1353` increments `marketSalePaths.defaults`, `:1354-1360` lowers the buyer's `counterpartyStanding`, and `:1364-1368` calls `recordDefaultReputation(next, contract.buyer, ...)` with reason `'forward contract defaulted'` (which also increments the buyer's `defaults`, `reputation.ts:238`) (source-verified).
- **Fix assessment:** valid as written. It is a prerequisite for the F-27-2 tightening, so the two must land together.

## New findings (enhancement pass)

## NEW-01 (Medium) A score-band blacklist has no working appeal, though the block names one

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/buyer-standing.ts:137-155` marks a buyer blacklisted either from the band or from `blacklistedBuyers`, and always returns `enablingTool: 'appeal_contract_default'`; the appeal tool at `src/farmbench/tools/registry/market-channels.ts:234-243` refuses unless the buyer is in `blacklistedBuyers`.
- **Why it matters:** a buyer blacklisted by score (< 15, reachable by repeated hits) is told to appeal, but the appeal tool rejects with "buyer is not blacklisted". The only remediation the agent is pointed at is a dead end, and the block cannot be lifted through the public surface.
- **Fix:** make `appeal_contract_default` accept a score-band blacklist too (e.g. check `getBuyerStanding(...).blacklisted`), or return a different enabling tool for the band case. Regression: positive - a band-blacklisted buyer can file an appeal and the granted appeal restores its score; negative - a buyer that is neither band- nor list-blacklisted is still rejected.

## NEW-02 (Low) Appeal evidence is not buyer-scoped and the review draw never decides

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-contracts.ts:174-189` accepts any application starting with `buyer_default:` (or any safety-inspection notice) regardless of which buyer it belongs to; `src/farmbench/tools/registry/market-channels.ts:265-279` computes a seeded `draw` but sets `granted = true` unconditionally and returns `reviewDraw`.
- **Why it matters:** one buyer's default marker unlocks appeals for every buyer, and the "review" is always granted, so `reviewDraw` in the response is cosmetic and the `granted ? ... : ...` branches are dead. That makes the blacklist a 25,000-cent formality once any default evidence exists anywhere.
- **Fix:** scope the evidence lookup to the appealing buyer (`buyer_default:<contractId>` for that buyer's contracts), and either use `draw` in the grant decision with a published threshold or remove it and document that a corroborated appeal is always granted. Regression: positive - buyer A's marker does not satisfy buyer B's appeal; negative - a corroborated appeal for A still restores A's reputation.

## Enhancement pass summary

| ID | Original severity | Disposition | Notes |
|---|---|---|---|
| F-27-1 | High | Confirmed | `buyerDefaultKey` still has no writer (`marketing-contracts.ts:151,836-838,941-948`) |
| F-27-2 | Medium | Confirmed | One hit -> `watch`; band rule unchanged (`reputation.ts:99-106,266-278`) |
| F-27-3 | Medium | Confirmed | `buyerChannelGate` still honey-only (`apiary-quality.ts:963-993`) |
| F-27-4 | Low | Confirmed | Seller shortfall still charged to the buyer (`marketing-contracts.ts:1334-1368`) |
| NEW-01 | Medium | New | Band blacklist has no working appeal |
| NEW-02 | Low | New | Appeal evidence not buyer-scoped; always granted |

Counts: confirmed 4 / corrected 0 / invalidated 0 / superseded 0 / needs-runtime 0; new 2.
