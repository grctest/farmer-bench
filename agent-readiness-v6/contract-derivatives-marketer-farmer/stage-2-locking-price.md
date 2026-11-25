# Stage 2: Locking price — contract-derivatives-marketer-farmer

## Stage verdict

Partially functional (clamped pricing real; caller price fallback open — source-verified)

## Scope

`sign_marketing_contract` forward/deferred-pay/HTA/basis/min-price and `price_hta`: eligibility, engine offer, bounded basis/floor, fee bands, capacity/moisture, delivery slot/day, quantity and duplicate ids.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `sign_marketing_contract` (`markets`, M/A/E) and `price_hta` — single entries; `signForwardContract` is the shared handler | source-verified |
| Provider schema / fallback / aliases | Handler reads type, cropId, buyer, quantity, unit, basePriceCentsPerUnit, basis/floor, capacityBu, maxMoisturePct, deliveryDay/Slot, paymentDay | source-verified |
| Dispatcher validation | Phase/external-labor gates, schema validation and `REQUIRED_TOOL_ARGS` where declared; sign handler rejects invalid terms with `VALIDATION_ERROR` | source-verified |
| Handler | `registry/markets.ts#sign_marketing_contract` → `signForwardContract`; `price_hta` → HTA repricing path | source-verified |
| Engine mutation | `signForwardContract` clamps floor/basis to `FORWARD_TERM_BANDS`, caps min-price fee via `MIN_PRICE_FEE_BPS`, posts fee once, appends a contract with engine-derived price and unique `FWD-` id | source-verified |
| Scheduler / Night caller | `settleDueForwardContracts` collects deferred receivables at Night; delivery settlement runs through `market-system.ts` | source-verified |
| Persisted state / invariants | `state.market.contracts` bounded/validated; contract ids unique by year/day/sequence; delivery slot phase order checked | source-verified |
| Observation / alert | `get_market_standing`/`get_profit_levers` and observation deadlines expose contracts, delivery slots and enabling tools | source-verified |
| Ledger / NAV / scoring | Signing fee posts `marketing`/`cash` once; contract notional becomes receivable/inventory value at delivery and enters `computeNav` | source-verified |

## Positive path

Signing an HTA on a quoted crop with an out-of-band basis is clamped to `FORWARD_TERM_BANDS`, records `ignoredArgs`, and produces a state-valid contract with a unique id and a bounded fee.

## Negative / guard path

Blacklisted buyer returns `BUYER_BLACKLISTED`; quantity over `capacityBu` returns `CAPACITY_EXCEEDED`; a passed delivery slot is rejected; caller floor/basis overrides are clamped. An unquoted crop currently inherits caller `basePriceCentsPerUnit` (M-35-2).

## Exact source citations

- src/farmbench/engine/marketing-contracts.ts#signForwardContract#forwardOfferPriceCents#FORWARD_TERM_BANDS
- src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS#CONTRACT_FEE_BANDS
- src/farmbench/tools/registry/markets.ts#sign_marketing_contract#price_hta

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-35-2 (Medium)** — Caller base price becomes contract truth when the market has no quote.
