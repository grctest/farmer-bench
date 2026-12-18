# Stage 7 - Settlement ticket

**Question:** trace cash or receivable posting and any buyer-standing effect for each species.

## What the docs say

- [[finance#Ledger]]: every money movement is a balanced posting; a posting that does not balance is rejected.
- [[scoring#Settlement trust boundaries]]: settlement prices, quantities, identities and prerequisites come from persisted state; `removeHeadAndValue` is the single proportional head/value write-down.
- [[community-welfare#Counterparty reputation]]: reputation adjusts prices and terms per counterparty and is earned through sale behaviour.
- [[livestock-systems#Movement, processing, and reportables]]: processor doors retain their own settlement bases.

## What the code does

For beef-calf and piglet (the cull-product branch is not taken):

- **Cash/receivable:** `sellLivestockProduct` posts through `livestockSaleBookValueEntries` (`src/farmbench/engine/livestock-value.ts:369-445`). Proceeds debit `cash` unless a processor pickup is booked (`schedulePickup: true` or `channel: 'processor'`), in which case they debit `receivables` and append a `processing` scheduled item (`registry-livestock-sales.ts:1487-1518`).
- **Receivable collection:** `settleDueProcessing` at Night posts cash debit / receivables credit on the due day (`src/farmbench/engine/market-system.ts:1124-1160`), so the receivable is not a dead letter.
- **Inventory:** the sold units are removed from the lots, and any `weanedPremiumCents` is consumed proportionally (`registry-livestock-sales.ts:1298-1336`; `livestock-value.ts:286-317`).
- **Standing:** `recordSaleReputation(state, 'processor', revenueCents)` always runs and adds +1 (or +2 at >= 50,000 c) to the processor counterparty (`registry-livestock-sales.ts:1498-1518`; `src/farmbench/engine/reputation.ts:252-259`).
- **Quality gates before cash:** lot food-safety hold, herd sale gate, traceability, withdrawal and seeded residue test (with a once-keyed 30,000 c fine and -10 processor standing on failure) at `:616-911`.
- **Species-specific stages:** welfare premium from the mapped herds (`:1056-1073`), certification premium (`:921-934`), honey buyer band (not relevant here).

## Assessment

**Works:** the posting is balanced and deterministic; cash lands for a normal sale and a receivable is collected at Night for a pickup; processor standing moves; a failed residue test rejects before cash and posts at most one fine.

**Broken or missing for an AI agent:**
- **The weaned premium has no ledger asset leg (Medium, F4).** `weanedHeadPremiumCents` is added to NAV (`src/farmbench/engine/scoring.ts:801`, `:845`, `:956`; `livestock-value.ts:319-341`) but nothing debits `inventory` when the premium moves from herd to lot. At sale, `bookValueCents` includes the premium (`registry-livestock-sales.ts:1314-1318`) and `livestockSaleBookValueEntries` credits `inventory` by value + premium (`livestock-value.ts:392-409`). The inventory account therefore drifts below the sum of lot book values by every premium sold, with no invariant reconciling the two.
- **No settlement-ticket net key.** The sale result publishes `revenueCents`, `bookValueCents`, `priceCentsPerUnit`, etc., but no `netCents`/`payoutCents`, so the shared receipt component cannot build a reconciled ticket for it (the existing UX spec notes the same gap).
- **Buyer standing is recorded but not priced** on this outlet: the sale does not pass a counterparty score into `settledLotPriceCents`, unlike elevator/direct channels. That is defensible (the catalog price is the authority), but the result offers no price-multiplier row to explain it.
- **Pickup head label:** for a piglet lot the pickup item records `head: quantity` because `headRemoved` is 0 (`:1442`), which is correct in units but easy to misread as animals removed at sale.

**Fix:** post the weaned premium to `inventory` when it is created (or exclude it from the sale's inventory credit and book it as a realized gain), add `netCents` to the result, and publish the standing multiplier (or an explicit "not priced" note) beside the recorded standing delta.
