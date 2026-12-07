# Findings and fixes (buyer reputation)

## F-27-1 (High) Buyer-default blacklist is unreachable

- **Evidence class:** source-verified + committed-artifact.
- **Where:** `src/farmbench/engine/marketing-contracts.ts:836-838` (reads `buyerDefaultKey` from applications), `:941-948` (only writer of `blacklistedBuyers`), `:151-153` (`buyerDefaultKey` definition), `:301-313` (clear on appeal); `lat.md/marketing-channels.md:37`.
- **Why it matters:** the advertised mechanic "defaults blacklist buyers" cannot occur. No workflow writes the `buyer_default:<contractId>` marker, so the haircut/blacklist branch never fires. A buyer who fails to pay is not blacklisted, so the sale surface never removes them for nonpayment.
- **Fix:** write `buyerDefaultKey(contract.id)` when a deferred-pay contract's payment date passes without funds (or add an explicit buyer-default tool), and keep the appeal path (`appeal_contract_default`, `registry.ts:335`) clearing it. Alternatively blacklist directly in `recordDefaultReputation` on a contract default.
- **Regression scenarios:** positive — a due deferred-pay receivable with no buyer funds triggers the 50% haircut, a `BUYER_DEFAULT` notice, `blacklistedBuyers` containing the buyer, and `BUYER_SUSPENDED` on its next sale; negative — a funded receivable settles at par and leaves the buyer unblacklisted.

## F-27-2 (Medium) One default does not blacklist; `recordDefaultReputation` only lowers the score

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/reputation.ts:266-278`, band thresholds `:99-106`.
- **Why it matters:** from neutral 50 a default yields 20–25 (`watch`), still allowed to trade. Blacklisting requires score < 15, i.e. two or more hits. The documented "defaults blacklist buyers" behaviour is materially weaker than advertised.
- **Fix:** either apply an explicit blacklist flag on contract default, or document the multi-hit band rule and expose `defaults` as the trigger (e.g. blacklist at `defaults >= 2`).
- **Regression scenarios:** positive — a second default crosses into `blacklisted` and blocks sale; negative — a single default leaves the buyer in `watch` and sellable (if that is intended).

## F-27-3 (Medium) `buyerChannelGate` is honey-only, not the blacklist seam

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/apiary-quality.ts:963-993`; sole caller `src/farmbench/tools/livestock/registry-livestock-sales.ts:1004`.
- **Why it matters:** the prompt treats `buyerChannelGate` as the general "blacklisted buyer removed from dispatcher" gate. It only gates honey and reads an apiary band, not general counterparty blacklist. Auditors could wrongly conclude blacklist enforcement is centralized here.
- **Fix:** document that `buyerStandingBlock` (`buyer-standing.ts:148`) is the general gate and `buyerChannelGate` is the honey capacity gate; no code change required if that is intended.
- **Regression scenarios:** positive — a blacklisted elevator is blocked at `sell_spot` by `buyerStandingBlock`; negative — honey with a suspended apiary band is blocked by `buyerChannelGate` regardless of general counterparty score.

## F-27-4 (Low) Seller shortfall is recorded as a buyer default

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-contracts.ts:1334-1368`.
- **Why it matters:** when the farm under-delivers, the code reduces the buyer's standing and calls `recordDefaultReputation(next, contract.buyer, ...)` with reason `'forward contract defaulted'`. The buyer is penalised and its `defaults` counter increments for the seller's failure, polluting buyer reputation.
- **Fix:** apply the standing hit to the seller's own counterparty record (or a neutral `seller_shortfall` reason) and do not increment the buyer's `defaults`.
- **Regression scenarios:** positive — a seller shortfall lowers the farm's standing, not the buyer's; negative — a genuine buyer nonpayment still hits the buyer.
