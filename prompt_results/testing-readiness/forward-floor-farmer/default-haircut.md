# Default haircut — forward-floor farmer

## Verdict

**Guarded.** A delivery default permanently marks the buyer and reprices future terms at a 50% haircut.

## Design intent (lat.md)

`lat.md/marketing-channels.md#Forward contracts and collections` covers delivery, default and collections; `lat.md/finance.md#Credit and debt` covers receivable/default consequences; prompt §3.3 requires `[[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT]]` to mark the buyer permanently.

## Current-source verification

- **runtime-probed** `BUYER_DEFAULT_HAIRCUT_PCT` → `0.5`; `buyerDefaultKey('C-1')` → `buyer_default:C-1` (`marketing-contracts.ts:142,145`). This closes the prior "source-verified only" caveat.
- **source-verified** `marketing-contracts.ts:776-784` — settlement applies `Math.round(receivableCents × BUYER_DEFAULT_HAIRCUT_PCT)` when `buyerDefaultKey(contract.id)` is marked.
- **source-verified** `:1266-1290` persists the blacklist marker; `:473-478` refuses a re-sign with a defaulted buyer; `reputation.ts:106,255` applies `reputationPriceMultiplier` to future terms.
- **source-verified (citation correction)** `reputation.ts` exports no `buyerStanding`; the authorities are `buyer-standing.ts:31` (`buyerStandingKey`), `:129` (`buyerStandingBlock`) and `:144` (`recordSaleReputation`).

## Observed state changes / rejection codes / score effects

- **source-verified + runtime-probed:** a shortfall on a marked contract settles receivables at 50%; the buyer key is persisted, so a re-sign attempt returns `BUYER_BLACKLISTED` after the phase boundary.
- **Rejection codes:** `BUYER_BLACKLISTED` on re-sign; collection errors otherwise.
- **Score effect:** the haircut reduces realized cash/NAV; the standing penalty reprices future terms.

## Gap

No functional gap. The prior evidence gap (constants not probed) is resolved this pass; the remaining note is a citation fix for `buyerStanding`.

## Fix direction (prose only)

Correct the prompt/`lat.md` citation from `reputation.ts#buyerStanding` to `buyer-standing.ts#buyerStandingBlock` plus `reputation.ts#reputationPriceMultiplier`; keep the persisted `buyerDefaultKey` marker/blacklist as the default authority.

**Evidence: runtime-probed + source-verified.**
