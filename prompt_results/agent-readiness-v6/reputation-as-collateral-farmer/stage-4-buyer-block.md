# Stage 4 - Buyer block

Verdict: **Partially functional**.

Goal: `buyerStandingBlock` refuses a sale at a suspended buyer and returns the enabling alternative.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:222`) returns `BUYER_SUSPENDED` with `enablingTool` | source-verified |
| Blacklist sources | persisted `marketSalePaths.blacklistedBuyers` (`:188-191`) and the score band `blacklisted` (`:193-195`), recorded as `blacklistCause` of `band`, `list` or null | source-verified |
| Enabling tool | `appeal_contract_default` only when cause is `'list'`; otherwise `get_market_standing` (`:229-233`) | source-verified |
| Consumers | `market-system.ts:1579`; `marketing-contracts.ts:1096`; community/coop outlets | source-verified |
| Alerts | `observe-alerts.ts:3254-3266` caps blacklist alerts and names `appeal_contract_default` |
| Remediation | the appeal tool accepts only persisted-list buyers, per the engine comment (`:218-221`) | source-verified |

## Gate results

- Exposed: pass.
- Reachable: pass.
- Executed: pass - one structural block before any penalty.
- Effective: pass - the block is state-derived, not caller-supplied.
- Observable: pass - cause is published.
- Recoverable: **partial** - a band-derived blacklist has no remediation path (REP-02).
- Settled/durable: pass.
- Repeatable: pass.

Finding: REP-02 (Medium).
