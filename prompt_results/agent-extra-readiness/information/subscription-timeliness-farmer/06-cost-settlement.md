# Stage 6 — Cost settlement

## Question

Is the subscription fee and the per-visit advice cost a real cash debit (ledger posting + `cashCents` change), or merely a displayed number?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (lines 7–11): "Every money movement is a balanced posting against a fixed chart of accounts", with `postLedgerEntry` and `accountBalanceCents` as the primitives. `lat.md/information-programs.md#Sensors and subscriptions` (line 17) says subscriptions charge via `advisedVisitCostCents`; the catalog (lines 32–85) publishes `costCents` per offer.

## What works

- **The subscription fee is a real debit.** `subscribe` calls `payCash(state, offer.costCents, ...)` at `info-economy.ts:461-465`. `src/farmbench/tools/registry/info-common.ts#payCash:53-81` posts a balanced `professional_fees` debit / `cash` credit via `postLedgerEntry` and re-derives `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`. Seed-1: subscribing to `agronomy_service` moved cash `10,000,000 → 9,958,000` cents (Δ **−42,000**, exactly `costCents`). The tool also pre-checks cash (443–452) and owner hours (453–456), so it cannot be bought for free.
- **The uncovered visit cost is a real debit.** `get_advice` posts its own `professional_fees`/`cash` entry at `info-advice.ts:187-206` when `visitCostCents > 0`, then recomputes `cashCents` from the ledger (line 214). Seed-1: the pre-subscription `crop_consultant` read left cash at `9,985,000` (Δ −15,000 from `10,000,000`), matching `source.costCents`.
- **The covered visit is a real waiver, not a free claim.** When a subscription covers the source, `advisedVisitCostCents` returns `0`, `get_advice` skips `postLedgerEntry` (line 188 branch), and `data.costCents` is `0` with `publishedCostCents` still showing `15000` (lines 240–241). Seed-1 post-subscription read: `cashDeltaFromPostVisit: 0`, `costCents: 0`. The agent pays once for the term rather than per visit.
- Both prices are source-derived (`PUBLISHED_ADVICE_SOURCES`, `info-network.ts:48-129`), not caller-supplied, so the agent cannot mint a discount by passing a cost argument.

## What is broken or missing for an AI agent

- **No proration or expiry-time accounting.** Every offer is prepaid for 365 days (`info-subscriptions.ts:32-85`); subscribing on day 360 buys a full year that the 365-day run may never use. The `expiresYearIndex`/`expiresDay` computed in `#createActiveSubscription:103-120` are stored and filtered by `activeSubscriptions:123-136`, but there is no refund or pro-rated value in NAV. This is an economics-quality caveat rather than a settlement failure (the fee is genuinely debited).
- **The purchase is scored as pure cost.** No NAV bucket credits prepaid information subscriptions, so a profit-seeking agent sees only the cash outflow. This matches the broader `lat.md/agent-readiness.md` note that some capital purchases lack NAV buckets; it is outside the narrow fidelity/timeliness lens but affects the "turn a profit" persona.
- **The negative-cash guard is not a settlement bug.** `get_advice` correctly refuses a visit when `cashCents < visitCostCents` (`info-advice.ts:108-117`); this was not exercised as a failure in the seed-1 persona because starting cash is ample.

## Fix

1. No ledger fix required — settlement is real. Add a regression test asserting the ledger has exactly one `professional_fees` debit for the subscription and one for each uncovered advice visit, and none for covered visits.
2. If profitability is in scope, add a `prepaidInformation` NAV bucket (or amortize the fee over `durationDays`) so the purchase is not scored as an unrecoverable loss; coordinate with `src/farmbench/engine/scoring.ts#computeDetailedNav`.
3. Surface `costCents` and the waived amount in the `info` observation view (stage 1 fix) so the agent can see the prepaid asset's value.

## Evidence citations

`src/farmbench/tools/registry/info-economy.ts#subscribe:391-488` (payment 461–465); `src/farmbench/tools/registry/info-common.ts#payCash:53-81`; `src/farmbench/tools/registry/info-advice.ts#get_advice:102-117`, `#ledger:187-206`, `cashCents:214`, `#data:240-241`; `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG:32-85`, `#createActiveSubscription:103-120`; `lat.md/finance.md#Ledger:7-11`; probe fields `fidelityAndDelivery.subscribe` and `fidelityAndDelivery.post.costCents`.
