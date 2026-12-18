# Stage 3 — Fee authority

**Classification: fully functional.** `calibratedPollinationFeeCentsPerHive` is the single price authority for a booking; the per-offer bid jitter is seed-derived, not caller- or channel-gate-supplied, and the settlement reads the persisted contract fee. No finding at this stage.

## Complete trace

| Step | Current reality (exact symbol / line) | Evidence class |
| --- | --- | --- |
| Public tool / action | `manage_bees action=offers` (publishes `feeCentsPerHive` per offer) and `action=accept_contract` (commits the contract at that fee) via `apiary.ts#invokeApiaryTool:20-27`. | source-verified |
| Exact schema | No caller fee argument is admitted: `offerId`, `hiveCount`, `fieldId`, `cropId` only (`input-schema-fallbacks.ts#fallbackArgKeysFor:1401-1420`); price-like keys are filtered by `REJECTED_PRICE_ARG_KEYS` (`:752`) except for `PRICE_ARGS_USED_BY_TOOL` (`:783`) entries, and `manage_bees` has no entry there. | source-verified |
| Registration / availability | Single `manage_bees` entry (`apiary.ts:42-55`, `tools/registry.ts:203`, `:844`, `:1054-1088`), provider-visible. | source-verified |
| Handler | `pollinationOffers` computes `feeCentsPerHive = Math.max(1, Math.round(calibratedPollinationFeeCentsPerHive() * bidFactor))` (`registry-apiary-contracts.ts:168-175`); `bidFactor = seed.length > 0 ? 0.9 + uniform(seed,'apiary',yearIndex,'pollination-bid',0)*0.2 : 1` (`:168-171`). `accept_contract` copies `offer.feeCentsPerHive` verbatim onto the contract (`:486`) and computes `feeDepositCents` from it (`:467-469`). | source-verified |
| Engine mutation | Calibrated authority: `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive:551-557` returns the midpoint of `CALIBRATED_APIARY.pollinationContractCentsPerHive` band `{min: 6500, max: 9000}` (`:515`) = **7,750 cents/hive**. Booking share: `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE = 0.25` (`:4`). | source-verified + committed-artifact |
| Scheduler / Night caller | Night settlement reads `contract.feeCentsPerHive` (`bees.ts:1803`, `:1806-1808`) and re-derives the booking fee from the same share (`:1797`), never from a caller-supplied price. | source-verified |
| Persisted state / invariants | Contract stores `feeCentsPerHive`, `feeDepositCents`, `depositAppliedCents`, `settlementCents`, `feeFactor`; `assertApiaryContracts` re-derives `settlementCents` from `feeCentsPerHive × colonyIds.length × POLLINATION_BOOKING_FEE_SHARE` for `booking` kind (`invariants-livestock.ts:823-847`). | source-verified |
| Observation / alert | Offers publish the fee; `get_field_status` pollination block publishes the realized factor (`tools/registry/observability.ts:805-...`); apiary status publishes contract ids/status (`diversification.ts:448-451`). | source-verified |
| Ledger / NAV settlement | Deposit `debit cash / credit custom_work` at acceptance (`registry-apiary-contracts.ts:520-540`); refund under `pollinationDepositRefundOnceKey` on cancel (`:295-318`); final income `debit cash / credit custom_work` under `pollinationSettlementOnceKey(contractId, yearIndex)` (`bees.ts:1912-1951`); `pollinationDepositPostedCents` reads the real advance from the journal (`apiary-booking-fee.ts:52-66`). | source-verified |

## Evidence matrix

| Claim | Check | Result | Class |
| --- | --- | --- | --- |
| Fee from calibrated authority | `calibratedPollinationFeeCentsPerHive()` is the only base in `pollinationOffers` | Pass | source-verified |
| Immune to caller override | No fee argument in `manage_bees` schema; price keys filtered | Pass | source-verified |
| Immune to channel-gate override | Settlement reads persisted contract fee; no channel reads a price arg | Pass | source-verified |
| Seed jitter is not caller-controlled | `bidFactor` from `uniform(seed, 'apiary', yearIndex, 'pollination-bid', 0)` | Pass | source-verified |
| Booking share single-sourced | `POLLINATION_BOOKING_FEE_SHARE` re-exported by `bees.ts:455`; used by tool, engine, invariant | Pass | source-verified |
| No double credit | deposit + (settlement − deposit) = settlement; once-keys on deposit/refund/settlement | Pass | source-verified |

## Arithmetic note (source-derived, not a runtime claim)

At the calibrated midpoint the fee is 7,750 cents/hive; seed jitter bounds it to roughly 6,975–8,525 cents/hive. A 10-hive booking deposit is about 19,375 cents (25%); full delivery can pay up to ~77,500 cents × feeFactor. Establishing 10 colonies costs 250,000 cents of capital (`hive_value_cents` 25,000) carried as an apiary asset. These figures show the loop is **economically coherent** (fee is material relative to a durable hive asset) but do **not** prove a seed-specific 365-day profit: no dispatcher probe was run. **source-verified arithmetic; runtime-probed: none.**
