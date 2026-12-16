# Stage 2 - Locking price

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `sign_marketing_contract`, `price_hta` registered |
| Reachable | Pass - M/A/E, buyer/crop eligibility |
| Executed | Pass (source) - contract persisted, fees post |
| Effective | Pass (source) - engine offer price; caller floors/basis clamped |
| Observable/recoverable | Pass - ignored args reported; stale signal refused |
| Settled/durable | Pass (source) - one contract id, fee once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Forward offer price is engine-derived | `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents`, `#FORWARD_PREMIUM_BPS` | SV |
| Caller terms are clamped to calibrated bands | `#signForwardContract`; `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` | SV |
| Fee bands are calibrated | `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` | SV |
| HTA pricing is one-shot and advisory-signal bounded | `#priceHtaContract`; `src/farmbench/engine/market-advice.ts#adviceHtaDecision` | SV |
| Basis signal is accuracy-weighted and term-capped | `src/farmbench/engine/market-advice.ts#adviceBasisLockDecision` | SV |
| Contract status rules are invariant-checked | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | SV |

## Trace

- Tools: `sign_marketing_contract`, `price_hta` (M/A/E).
- Availability: buyer/crop, capacity, delivery slot.
- Handler mutation: contract record, ledger fee, receivable.
- Night: settlement at delivery.
- Persisted state: contract status.
- Observation: deadlines via `namedDeadlines`.
- Ledger/NAV: fee + receivable.
- Rejection/recovery: duplicate signing, stale advice.

## Notes

Caller basis/floor values are accepted only when no signal is used, and are clamped.
