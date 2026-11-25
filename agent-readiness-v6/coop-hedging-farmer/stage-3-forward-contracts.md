# Stage 3 — Forward contracts

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, and `claim_force_majeure`: engine-priced terms, delivery slots, inventory/unit gates, fees, shortfall penalties, default haircuts, receivables, and live `settleDueForwardContracts` callers.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`sign_marketing_contract`, `price_hta`, roll/cancel/force majeure) | registered once, `finance`, `M/A/E` |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `basis`, `type`, `qty`, `deliverySlot`, `price` price args admitted for engine use |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | finance invokes | prices forwarded to engine helpers which re-derive terms |
| Engine mutation | `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS`, `#signForwardContract`, `#settleDueForwardContracts`, `BUYER_DEFAULT_HAIRCUT_PCT`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` | contract state, receivables, shortfall/default effects |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` calls `settleDueForwardContracts` | confirmed live Night caller |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | state-valid pricing variants |
| Observation | `get_profit_levers`/`get_shared_market` | contracts and delivery slots visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | settlement cash/receivables once |

## Positive path

`signForwardContract` derives premium from `FORWARD_PREMIUM_BPS` and validates delivery slots and inventory units; `settleDueForwardContracts` settles at Night with shortfall penalty and buyer-default haircut applied from engine constants. HTA/basis and force-majeure write state-valid `pricingVariant`/evidence.

## Negative / guard path

Invalid delivery slot, insufficient inventory/units, or invalid force-majeure evidence returns validation codes without corrupting state. Previously invalid HTA/basis and force-majeure invariants were remediated (source-verified state-valid variants).

## Findings

No stage-specific finding.
