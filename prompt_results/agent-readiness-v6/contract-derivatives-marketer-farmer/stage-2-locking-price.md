# Stage 2 — Locking price

`sign_marketing_contract` (`M/A/E`) for forward, deferred-pay, HTA, basis and
min-price; `price_hta` (`M/A/E`) for an open HTA.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `marketChannelsToolEntries` `src/farmbench/tools/registry/market-channels.ts` |
| Reachable | Pass | source-verified | cash for min-price fee; buyer not blacklisted |
| Executed | Pass | source-verified | `signForwardContract` `src/farmbench/engine/marketing-contracts.ts:404-698` |
| Effective | Pass | source-verified | price from engine mark: `marketPrice(...) || basePrice` (`:528-529`); `forwardOfferPriceCents` (`:388-401`) |
| Observable | Pass | source-verified | contract record returned; blacklist refusal names `appeal_contract_default` (`:481-490`) |
| Settled/durable | Pass | source-verified | `FORWARD_TERM_BANDS`/`CONTRACT_FEE_BANDS` clamps; min-price fee posted once (`:604-636`) |
| Repeatable | Pass | source-verified | multiple contracts per day get sequential ids (`:638-640`) |

## Trace

- Caller price handling: `basePriceCentsPerUnit` is required but is only a
  fallback when the engine mark is 0 (`:528-529`); forward price is the engine
  offer, min-price floor is clamped to `±floorBandBps`, basis is clamped to
  `±basisMaxAbsCentsPerBu` (`:544-583`).
- Validation: unit not `acre`, delivery day 1..365, slot ordering, capacity and
  moisture ceilings (`:412-510`).
- Engine mutation: appends to `market.contracts` (`:681-683`).
- Scheduler/Night: `settleDueForwardContracts` `marketing-contracts.ts:812`;
  `advanceMarketRhythmNight` `src/farmbench/engine/market-rhythm.ts`.
- Persisted state: `ForwardMarketingContract` `src/farmbench/engine/markets.ts`.
- Observation: contract status.
- Ledger/NAV: min-price fee debit; settlements at delivery.
- Source symbols: `src/farmbench/engine/marketing-contracts.ts#signForwardContract`,
  `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents`.

Stage verdict: **fully functional** (source-verified).
