# Stage 2 — Opening and eligibility (forward contract)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Buyer offers the crop | Catalog channel must include the crop (or `*`) | Pass |
| Delivery slot | Must be a supported slot for the buyer; past slot on the same day rejected | Pass |
| Terms validated | Positive quantity/price, delivery day 1..365, deferred payment day required and after delivery, `paymentDay === deliveryDay` rejected | Pass |
| Capacity spec | `CAPACITY_EXCEEDED` when quantity > `capacityBu` | Pass |
| Blacklisted buyer | `BUYER_BLACKLISTED` with `appealTool: appeal_contract_default` | Pass |
| Unique id | `FWD-<year>-<day>-<padded contracts.length + 1>` | **Low risk (FWD-C)** |
| Rejected opening posts nothing | All validation returns before the min-price fee and contract append | Pass |

Finding **FWD-C** (Low): the id is count-based. Contracts are currently only updated in place (no removal found in `marketing-contracts.ts`/`market-sale-paths.ts`), so it is safe today, but any future pruning would allow collision. Fix: persist a high-water sequence. Positive regression: settle then sign → distinct ids. Negative: a duplicate id is rejected.
