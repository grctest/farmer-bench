# Stage 3 - Forward contracts

Signing, HTA pricing, roll, cancel and force-majeure, plus delivery settlement, shortfall buyback, default haircut and collections. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `sign_marketing_contract` (markets 37), `price_hta` (markets 38), `roll_forward_contract` (122.5), `cancel_forward_contract`, `claim_force_majeure` each registered once | `src/farmbench/tools/registry/markets.ts:425,669`; `src/farmbench/tools/registry/advanced-systems.ts:1310,1656,1827` | source-verified | Pass |
| Reachable | `sign_marketing_contract` is `M/A/E`; buyer must be a catalog channel that handles the crop and offers a supported slot; contract type limited to `forward|deferred_pay|hta|basis|min_price` | `markets.ts:431-491` | source-verified | Pass |
| Executed - sign | `signForwardContract` validates crop/buyer/unit/quantity/day/slot/type, rejects blacklisted buyers (`BUYER_BLACKLISTED` + `appeal_contract_default`), rejects a passed delivery slot, enforces buyer capacity (`CAPACITY_EXCEEDED`) and moisture ceiling. Price is `crop.base_price.amount_cents` from the catalog; caller `price`/`priceCents` is rejected before signing | `src/farmbench/engine/marketing-contracts.ts#signForwardContract`; `markets.ts:499-510,582-618` | source-verified | Pass |
| Executed - HTA | `price_hta` locks the delivery reference on an open HTA once (`htaPriced` guard rejects repricing), using engine spot/advice, not a caller price; unpriced HTAs settle at delivery-day spot | `marketing-contracts.ts#priceHtaContract` | source-verified | Pass |
| Executed - roll | `roll_forward_contract` re-prices at the engine delivery-day quote, charges the per-unit carry fee, reports the captured spread as unrealized; new price never caller-supplied | `advanced-systems.ts:1307-1319`; `marketing-contracts.ts#rollForwardContract` | source-verified | Pass |
| Executed - cancel | `cancel_forward_contract` computes buyback at spot + `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (15) and a fee inside `CONTRACT_FEE_BANDS.htaShortfallCancellation`; an out-of-band caller fee is ignored and flagged `ignoredFeeOverride` (prior F21-02 fixed) | `marketing-contracts.ts:1595-1640`; `#cancelForwardContract` | source-verified | Pass |
| Executed - force majeure | `claim_force_majeure` grants `ACT_OF_GOD` only with inspector sign-off or weather record; otherwise `EVIDENCE_MISSING` / `NOT_FILED` and breach terms through the cancel path | `marketing-contracts.ts#forceMajeureClaimStatus` | source-verified | Pass |
| Night/phase settlement | `settleDueForwardContracts` runs on every market-system tick (`settleDueForwardContracts(next, clock, grainHandling)`), settling delivery, deferred-pay receivables at their payment day, and collections | `src/farmbench/engine/market-system.ts:551`; `marketing-contracts.ts:831` | source-verified | Pass |
| Effective - delivery | Delivery consumes matching inventory/unit; moisture-rejected quantity is excused; remaining shortfall is bought back at spot + standing-adjusted penalty (15 x (2 - termsMultiplier)) and paid from cash with an accounts-payable leg | `marketing-contracts.ts:1299-1364` | source-verified | Pass |
| Effective - buyer default | A recorded buyer default applies `BUYER_DEFAULT_HAIRCUT_PCT` (0.5) to the receivable, posts the haircut to `marketing`, credits `receivables`, records default reputation and blacklists the buyer | `marketing-contracts.ts:148,855-911` | source-verified | Pass |
| Effective - collections | A collection item `COLLECT-<contract>` is booked after 30 days **only when** `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` x haircut > 0; the constant is `0`, so at the published value no collection is ever booked | `marketing-contracts.ts:156,163,921-940`; `#settleDueCollections` | source-verified | F21-B (Low) |
| Observable | Contract status, receivables, deadlines and notices surface through observation and `get_upcoming_obligations`; blacklist is state-backed | `src/farmbench/engine/observe.ts`; `marketing-contracts.ts` data payloads | source-verified | Pass |
| Settled / durable | Receivables post once (set to 0 after payment); forward/deferred status rules are enforced by `assertStateInvariants`; HTA lock is one-shot | `src/farmbench/engine/state/invariants.ts` (forward/deferred contract status rules) | source-verified | Pass |
| Repeatable | Contracts settle through the same market-system tick across years; the shortfall path is idempotent per contract via `BUYBACK-<contract>` | `marketing-contracts.ts` | source-verified | Pass |

## Notes

- Caller economics: the sign path rejects caller prices outright rather than echoing them; the cancel path echoes an out-of-band fee (`ignoredFeeOverride`), matching the post-remediation F21-01/F21-02 fix notes (source-verified).
- `sellDueForwardContracts` is only reached through the market-system tick; a helper without that caller would not count, but the caller is present at `market-system.ts:551` (source-verified).
- Not established: profitability of a forward book over a season. That needs an executed run.
