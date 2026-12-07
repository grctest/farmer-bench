# Stage 3: Forward contracts

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: engine-priced terms, delivery slots, shortfall penalties, defaults, receivables and live Night settlement.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `sign_marketing_contract` | `markets.ts:401` | source-verified | pass |
| Exposed | `price_hta` | `markets.ts:612` | source-verified | pass |
| Executed | signing | `signForwardContract` (`marketing-contracts.ts:404`) used `markets.ts:558` | source-verified | pass |
| Executed | Night settlement | `settleDueForwardContracts` (`marketing-contracts.ts:812`), called `market-system.ts:435` | source-verified | pass |
| Effective | engine premium | `FORWARD_PREMIUM_BPS = 450` (`marketing-contracts.ts:135`) | source-verified | pass |
| Effective | shortfall penalty | `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`marketing-contracts.ts:137`) | source-verified | pass |
| Effective | buyer default haircut | `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`marketing-contracts.ts:148`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `sign_marketing_contract` takes the contract terms; the engine sets the price (`marketing-contracts.ts:395`).
- **Registration/availability:** markets domain, phase-gated.
- **Handler:** `markets.ts:558` calls `signForwardContract`.
- **Engine mutation:** delivery matches inventory/units; shortfall is bought back at spot plus penalty (`marketing-contracts.ts:1280`, `1586`).
- **Scheduler/Night caller:** `settleDueForwardContracts` from `market-system.ts:435`.
- **Persisted state/invariants:** contracts persisted under `market.contracts`.
- **Observation/alert:** default and shortfall paths record reputation and notices (`marketing-contracts.ts:999`, `1364`).
- **Ledger/NAV:** receivables post; default applies the haircut (`marketing-contracts.ts:840`).
- **Source symbol:** `settleDueForwardContracts` (`marketing-contracts.ts:812`).
- **Evidence class:** source-verified.

## Result

Forward contracts are engine-priced and settled in Night. No defect found in the traced scope. Not re-probed at runtime.
