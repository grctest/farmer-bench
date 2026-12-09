# The contract and derivatives marketer

## Verdict
Playable with manual fallback: the full elevator-contract, options, collection and marketing-plan toolset is reachable in Manual mode, but Guided Farm has no marketing desk, contract register, option chain or buyer standing, so price-locking is an expert-only workflow.

## Player loop
1. Read market prices, offers, report days, buyer standing, open contracts and option positions.
2. Lock price with the right instrument: forward, deferred pay, HTA, basis or minimum price; price an open HTA.
3. Roll or cancel when plans change; claim force majeure only with evidence.
4. Deliver, collect receivables, handle buyer defaults and appeal with evidence.
5. Hedge physical grain with options, watching premium, margin and calls.
6. Record the marketing plan and submit dated forecasts; review calibration.

## Required actions
- Orientation: `get_market_prices`, `manage_markets action=calendar|bid`, `get_market_standing`, `get_options`, `get_profit_levers`.
- Locking: `sign_marketing_contract`, `price_hta`.
- Living with contracts: `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`.
- Collection: delivery settlement, `appeal_contract_default`, Night collection.
- Options: `open_option`, `settle_option`.
- Plans and forecasts: `record_marketing_plan`, `get_marketing_plan`, `submit_forecast`, `get_forecast_calibration`, `manage_markets action=enable`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_market_prices` / bid board | Missing | Yes (inbox) | Job only | No price or offer board |
| `get_market_standing` | Missing | Yes (inbox) | Job only | Buyer standing not shown at contracting |
| `sign_marketing_contract` | Missing | Yes (schema form) | Job only | No contract ticket or variant comparison |
| `price_hta` | Missing | Yes, free-text contract id | Job only | No open-HTA list |
| `roll_forward_contract` / `cancel_forward_contract` | Missing | Yes, free-text ids | Job only | No contract register |
| `appeal_contract_default` | Missing | Yes | Job only | No default/blacklist view |
| `open_option` / `settle_option` | Missing | Yes (schema form) | Job only | No option chain or position list |
| `record_marketing_plan` / `get_marketing_plan` | Missing | Yes | Job only | No plan view |
| `submit_forecast` / `get_forecast_calibration` | Missing | Yes | Job only | No forecast entry or calibration display |
| Spot sale | Partial (`sell_product`) | Yes (`sell_spot` and channels) | Job only | Guided cannot reach the grain spot outlet |

## Critical gaps
1. **No marketing surface in Guided Farm.** The action catalog (`src/_astro/src/game/action-catalog.ts:41`) has no market, contract, option, plan or forecast action; the only sale is `sell_product`.
2. **No contract or position register.** Contract and option ids are free text in Manual (`src/_astro/src/islands/PlayScreen.tsx:239-274`), and the UI never lists open contracts, HTAs, receivables or option positions with their ids.
3. **No offer comparison.** Price variants, basis/floor bounds, fee bands, delivery slots and moisture terms are only visible if the player reads raw `get_market_prices` output in the inbox.
4. **No buyer-standing or default view.** `get_market_standing`, default markers and blacklist state have no dedicated UI, and appeal evidence requirements are not surfaced.
5. **No option chain or margin view.** Premium, strike, intrinsic/time value, margin requirements and calls must be inferred from raw tool output.
6. **No plan/forecast loop.** Marketing plans and dated forecasts have no entry form or calibration chart, so the discipline part of the persona is invisible.
7. **The AI cockpit is a generic job launcher** with no persona configuration or live intervention (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Marketing desk** card to Guided: offers by buyer/crop with price variant, basis/floor, delivery slot and fee; a Compare button before signing.
2. Add an **Open contracts** table (forward/HTA/basis/min-price, quantity, price, delivery, status) with Price HTA, Roll, Cancel and Collect actions.
3. Add an **Options** panel: chain by underlying/expiry/strike, premium and margin preview, positions with Settle.
4. Show buyer standing and default status beside each buyer, with Appeal and evidence checklist.
5. Add **Plan & forecast** entry with a calibration history chart.
6. Expose contract, position and receivable ids as entity options for Manual.
7. Add a receivables/collections list tied to the ledger.

## Priority
P1 - High. Price locking is the entire edge and Guided covers none of it; the tools exist, so the gap is UI composition and id plumbing.

## Acceptance script
1. Start a fixed-seed 365-day farm with grain in inventory.
2. Open Marketing desk and verify live offers with variant, basis/floor and delivery window.
3. Sign a forward contract; verify it appears in Open contracts with its id and price.
4. Roll it, then cancel another contract; verify fees and status are shown before confirmation and posted once.
5. Price an open HTA and verify the contract row updates.
6. Open an option hedge, verify margin/premium, then settle it and confirm the position cannot be settled twice.
7. Record a marketing plan and submit a forecast; verify calibration appears after the report day.
8. Manual: verify contract/position pickers exist.
9. AI: launch a generic run and confirm no marketer persona configuration or mid-run control exists.

## Core dependencies (out of scope)
- V35-02: hedge constraints are not enforced at settlement (Medium).
- V35-01 (repeated-settlement money mint) is reported closed; do not re-report.
- All required tools exist in `TOOL_REGISTRY`.
