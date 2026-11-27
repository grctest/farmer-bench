# Contract and derivatives marketer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `get_market_prices`, `manage_markets` (calendar/bid/enable), `get_market_standing`, `get_options` and `get_profit_levers` are registered reads; `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, `appeal_contract_default`, `open_option` and `settle_option` reach real handlers. `signForwardContract` clamps floors/basis and fees to calibrated bands and records `ignoredArgs`; `settle_option` ignores caller underlying price/exercise and marks from `marketPrice`; Night callers `advanceMarketRhythmNight`, `markOptionsToMarket`, `postOptionMarginCalls` and `settleDueForwardContracts` are live. Gaps remain: options have no physical-grain exposure gate, an arbitrary-crop contract can take a caller base price when the market has no quote, and buyer-default delayed collection is permanently zero-recovery. Technical support is therefore partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed; locked-price profitability, shortfall/default costs and hedge P&L are unmeasured. The published reference is a committed artifact for the scripted driver, not this persona.

## Scope

The elevator-contract marketer persona: HTA/basis/min-price contracts, rolls and cancellations, buyer-default collections, appeal, and options as a hedge, traced over a 365-day `standard` horizon. Co-op membership/patronage, crop production depth and processing are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus README/CHANGELOG read; traced the registry assembly, schema export, state availability, dispatcher validation/normalization/idempotency, handlers, engine mutation, Night market/margin order, observation, ledger/NAV and invariants. Searched callers of every named contract, option, rhythm and forecast helper. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 0; Medium 3; Low 1. A concurrent remediation wave may have closed a mapped item; re-check live source.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Locking price | [stage-2-locking-price.md](stage-2-locking-price.md) | Partially functional |
| 3 | Living with contracts | [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) | Partially functional |
| 4 | Collection | [stage-4-collection.md](stage-4-collection.md) | Partially functional |
| 5 | Options hedge | [stage-5-options-hedge.md](stage-5-options-hedge.md) | Partially functional |
| 6 | Plans and forecasts | [stage-6-plans-and-forecasts.md](stage-6-plans-and-forecasts.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues


- **M-35-1 (Medium):** `open_option` has no physical-grain exposure check, so naked speculative positions are reachable despite the persona's hedge-only premise.
- **M-35-2 (Medium):** `signForwardContract` uses caller `basePriceCentsPerUnit` as the price when `marketPrice` is zero, so an unquoted/arbitrary crop can get a self-authored contract price.
- **M-35-3 (Medium):** `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` makes the advertised delayed-collection path never schedule a recovery.
- **L-35-4 (Low):** `projectResistanceTrajectory` is a published advisory helper with no live caller.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
