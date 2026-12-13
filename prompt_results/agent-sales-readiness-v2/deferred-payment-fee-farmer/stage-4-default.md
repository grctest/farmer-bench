# Stage 4 - Default

Question: does `BUYER_DEFAULT_HAIRCUT_PCT` apply to the outstanding receivable once,
without also double-charging the storage fee?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Haircut constant | engine | `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` | `src/farmbench/engine/marketing-contracts.ts:143-148` | source-verified |
| Trigger | collection | `applications.includes(buyerDefaultKey(contract.id))` | `src/farmbench/engine/marketing-contracts.ts:855-859` | source-verified |
| Marker writer | none in production | grep: only definition, reads, tests | `src/farmbench/engine/marketing-contracts.ts:150-152` | source-verified |
| Haircut posting | collection | cash `paidCents`, marketing debit `haircutCents`, receivables credit full | `src/farmbench/engine/marketing-contracts.ts:855-892` | source-verified |
| Recovery rate | constant | `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` | `src/farmbench/engine/marketing-contracts.ts:161-163` | source-verified |
| Delayed collection | scheduled item | booked only when recovery > 0 | `src/farmbench/engine/marketing-contracts.ts:904-940` | source-verified |
| Appeal | `appeal_contract_default` | evidence-gated marker clear + standing restore | `src/farmbench/tools/registry/market-channels.ts:268-380`; `src/farmbench/engine/marketing-contracts.ts:174-195` | source-verified |
| Documented gap | lat.md | "no current public workflow writes that marker" | `lat.md/marketing-channels.md#Forward contracts and collections` | source-verified (doc) |

## What works

- The arithmetic is correct and once-only: on collection, the receivable is credited in full while cash receives `receivable - haircut` and `marketing` absorbs the haircut; the contract's receivable is then zeroed, so a replay cannot apply the haircut twice
  (`marketing-contracts.ts:855-915`).
- The haircut is a state marker, not a caller argument: no tool accepts a default flag, and the appeal is the only public interaction, gated by recorded evidence
  (`market-channels.ts:268-380`).
- The recovery rate is published as zero, so no phantom collection is scheduled
  (`marketing-contracts.ts:904-940`).

## What is broken or missing

- **The default path is unreachable in a real run.** Nothing writes
  `buyer_default:<contractId>`: the only references are the key builder, the collection
  read, the observation read and the appeal clear
  (`marketing-contracts.ts:150-152`, `:183`, `observe-views.ts:1478-1484`,
  `market-channels.ts:365`). Unit tests inject the marker directly. The published haircut
  therefore never applies to any agent action; `BUYER_DEFAULT_HAIRCUT_PCT` is dead in
  production. `lat.md/marketing-channels.md` already records this gap.
- **No buyer-default event source.** There is no seeded buyer failure, standing threshold, payment-miss clock or tool that records "buyer did not pay". Because collection is automatic in Evening, the farm can never observe the nonpayment before the marker would be needed.
- **Storage-fee/double-charge question is moot but unresolved.** Since no storage fee is ever charged (stage 2), the haircut cannot double-charge it; if the fee is added later, applying the haircut to a receivable that already nets the fee is correct, but nothing prevents applying it to the fee twice if both a net receivable and a fee line are introduced.
- **No default observability.** `get_contract_settlement` has no default line; the marker is only visible through the extended-systems observation.

## Verdict for this stage

Not functional end-to-end: the haircut math is right, but no workflow can produce a buyer default, so the stage cannot be exercised.

## Fixes

1. Add a state-derived buyer-default writer: a payment-miss clock (e.g. payment overdue by N days) or a seeded buyer-failure event that records `buyerDefaultKey(contractId)` and emits a notice with `appeal_contract_default` as the enabling tool.
2. Ensure the haircut applies exactly once to the outstanding receivable (already true) and, once the storage fee lands, apply it to the net receivable only.
3. Publish the default state and the appeal option on `get_contract_settlement`.
4. Reconsider the zero recovery rate: with a delayed-collection path defined, a positive recovery would make `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` live.

## Regression scenarios

- Positive: a buyer misses the payment day, the marker is recorded, collection pays 50% and books a loss notice; a later appeal with recorded evidence restores standing.
- Negative: paying on time never records a marker; replaying the evening tick never applies a second haircut.
