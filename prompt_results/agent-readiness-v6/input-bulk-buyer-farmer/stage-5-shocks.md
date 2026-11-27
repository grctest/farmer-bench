# Stage 5 — Shocks

## Stage verdict: Not functional

Fuel and fertilizer shocks exist in the catalog and the shock math is referenced by both quote paths, but the shock system is never created in the default `standard` ruleset.

## Scope

Trace price shocks, strikes, rationing, revised ETAs and inventory bridging without duplicate deliveries or caller-forged availability.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_supply_shocks` read group, `get_input_market` markets `*`, `order_input` inputs `*` | source-verified |
| Provider schema/fallback/aliases | no caller shock arguments admitted; `supplierStock` is the only caller availability key | source-verified |
| Dispatcher validation | standard validation | source-verified |
| Handler | `placeInputOrder` uses `activeSupplyShocks`, `supplyShockRationingPct`, `supplyShockSubstitutes`, `supplyShockPriceMultiplier` (input-market.ts:609-656); `dieselQuoteCentsPerL` uses the same multiplier (machinery.ts:851-860) | source-verified |
| Engine | `createSupplyShockSystem`, `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `activeRationingShock` (supply-shocks.ts:330,109,180,147) | source-verified |
| Night/system caller | `catalogSystemOptions` omits `supplyShocks` unless `rulesetId === 'realism_v1'` (systems.ts:81-94) | source-verified |
| Catalog | shocks.json has fuel/fertilizer/parts/grid/bridge/broadband rows; `fuel_terminal.price_shock_events=true` is an order-level seeded shock independent of the system | committed-artifact |
| Persisted state/invariants | `state.supplyShocks.records` only initialized in realism_v1 | source-verified |
| Observation | `activeShocks` empty in standard | source-verified |
| Ledger/NAV/scoring | partial fills charge only filled quantity | source-verified |

## Positive path

In `realism_v1`, a fuel rationing shock raises the shared diesel quote and clips yard delivery; a fertilizer spike raises `placeInputOrder` price and rations fill.

## Negative/guard path

Neutral rationing is 100 (no shock), and the ETA-revision notice is guarded by `rationingPct < 100` (inputs.ts:306-310), so no spurious notice fires.

## Findings

- **IB-01 (High):** wire `supplyShocks` into standard runs in `src/farmbench/engine/systems.ts#catalogSystemOptions` behind a reviewed run-config knob and initialize the seam in `createRun`; this is required for the persona's shock-riding claim.

Source label: source-verified except catalog JSON (**committed-artifact**). No runtime probe was run.
