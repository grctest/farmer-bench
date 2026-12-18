# Stage 8 — Settlement and evidence

Question: over a fixed-seed 365-day year, does the value actually land in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

A full scored season was not replayed (compute constraint). Instead the Night settlement call chain
was traced: `src/farmbench/engine/market-system.ts#createMarketSystem` (548) calls
`marketing-contracts.ts#settleDueForwardContracts` every Night, which owns contract delivery,
deferred-pay receivables, shortfall buybacks and force-majeure reconciliation.

## Where the money can land

| Path | Ledger posting | Reachable in a session? |
|---|---|---|
| Minimum-price signing fee | `marketing` debit / `cash` credit (`marketing-contracts.ts:638-654`) | **Yes** — only fully live fee charge. |
| Roll fee | `marketing` / `cash` (`advanced-systems.ts:1515-1532`) | No — tool unreachable (R1). |
| Cancel spread + fee | `cash`↔`marketing` (`advanced-systems.ts:1845-1901`) | No — invariant rejects (C1). |
| Force-majeure relief reconciliation | `marketing` debit / `cash` credit (`marketing-contracts.ts:1052-1068`) | No — relief cannot persist (F1); even then the contract state is invalid (F3). |
| Forward delivery revenue | `sellSpotLot` → cash or `receivables` for deferred pay (`marketing-contracts.ts:1279-1315`) | Yes, independent of roll/cancel. |
| Deferred-pay collection | `cash` debit / `receivables` credit (`marketing-contracts.ts:885-912`, `settleDueCollections` 323–371) | Yes, but see S1. |
| Buyer standing | `recordBuyerSale` on clean delivery (`1453-1455`); `recordDefaultReputation` on shortfall/buyer default (`1037`, `1407-1411`) | Yes for delivery/default; **no** for cancel or relief. |

NAV reads only cash, receivables and other posted balances (`src/farmbench/engine/scoring.ts`, 811,
901, 960–983); an open forward contract is not a NAV asset. So a roll/cancel/relief can only move NAV
through the postings above.

## Findings

### S1 [Medium] The seller-shortfall marker is also read as a buyer default

- **Where:** `settleDueForwardContracts` writes
  `buyerDefaultKey(contract.id)` when the **farm** is short (`marketing-contracts.ts:1367-1377`),
  but the deferred-payment branch reads the same marker as a **buyer** default
  (`878-883`), takes a 50% haircut (`BUYER_DEFAULT_HAIRCUT_PCT`, 148), blacklists the buyer
  (979–983), docks standing by 25 (984–987), and because the published recovery is 0%
  (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`, 163) books the haircut as a permanent write-off notice
  rather than a collection (940–967).
- **Why:** a partially delivered deferred-pay contract with a positive receivable and a shortfall
  causes the farm's own default to be charged back as a buyer default: half the receivable is lost,
  the innocent buyer is blacklisted (blocking future contracts, `signForwardContract:486-498`), and
  the contract stays `defaulted` with the receivable zeroed.
- **Evidence:** source-verified chain.
- **Fix:** use distinct keys (`seller_shortfall:<contractId>` vs `buyer_default:<contractId>`), and
  skip payment settlement for non-`pending_payment` contracts.

### S2 [Medium] Relief's economic benefit is invisible; only its fee is (would be) posted

- **Where:** `claim_force_majeure` posts nothing (`advanced-systems.ts:2017-2038`); the buyback the
  claim waives is only ever posted at delivery (`marketing-contracts.ts:1343-1366`), and the
  reconciliation fee is posted at delivery (`1049-1068`).
- **Why:** an agent cannot observe the value of relief in cash, NAV or standing; the only observable
  would be the avoided future buyback, which is never booked as a comparison. Buyer standing is
  unchanged by relief, so the "grant" is a memo until delivery.
- **Fix:** publish the waived amount on the relief notice/data (`waivedBuybackCents`) and reconcile
  it against the shortfall fee at delivery so the benefit is auditable.

### S3 [Low] Cancel and relief do not touch buyer standing

- **Where:** `advanced-systems.ts:1902-1945`, `2006-2038`; only delivery/default paths call
  `recordBuyerSale`/`recordDefaultReputation`.
- **Fix:** if cancellation/relief is meant to be excused, say so in the notice; if not, record a
  bounded standing delta.

## Season-level conclusion

Over a 365-day season the sales tech tree does not deliver the persona's loop:

1. The **roll** fee can never be charged (`R1`), so the "priced roll" is cosmetic in practice.
2. The **cancel** buyback and penalty can never commit (`C1`), so the spot buyback is cosmetic.
3. A **force-majeure filing** is refused until a field is non-trafficable, then poisons the Night with
   duplicate notices (`F2`); a **grant** cannot persist (`F1`). Relief is not merely uncalibrated, it
   is unreachable.
4. What remains live is the minimum-price signing fee and ordinary forward delivery/deferred-pay
   settlement, which are outside the roll/cancel/relief loop.

**Verdict: NOT READY** for this lens.
