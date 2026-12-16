# Stage 8 — Failure modes and recovery (forward contract)

Verdict: **Fully functional** with one Low finding. Evidence class: **source-verified**.

| Failure | Behavior | Result |
|---|---|---|
| Caller price | Rejected: "prices are engine-set" | Pass |
| Invalid terms | `VALIDATION_ERROR` with the reason; nothing posted | Pass |
| Capacity exceeded | `CAPACITY_EXCEEDED` with quantity/capacity | Pass |
| Blacklisted buyer | `BUYER_BLACKLISTED` with appeal tool | Pass |
| Delivery shortfall | Buyback penalty posted and paid; contract `defaulted`; standing hit; lien id | Pass |
| Blocked collateral | Pledged lots skipped and counted; notice names `pay_off_lien` | Pass |
| Duplicate settlement | Contract status leaves `open`; a second pass finds no remaining quantity | Pass |
| Insufficient cash for buyback | No cash gate: `cash` can go negative and is then swept by the operating line | **Low (FWD-D)** |

Finding **FWD-D** (Low): the buyback penalty posts to cash without a funds check, so a shortfall silently creates an overdraft or line draw. Fix: name `borrow_operating_line` in the notice and add a regression for cash-short settlement. Positive: the penalty is charged once and the notice names the next tool. Negative: no duplicate charge on a replay.
