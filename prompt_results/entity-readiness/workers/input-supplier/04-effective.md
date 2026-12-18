# Stage 4 — Effective (standing, price, terms, spatial seam)

**Gate.** The intended price/terms/compliance/economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale/outlet enforces the same gates. Verify `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `adjustReputation` change real price/terms/service fees from `input_supplier`'s persisted standing, and that the interaction uses spatial flags where the documented seam requires them.

**Stage result: Pass with defects** — standing is persisted and consequential, but the credit is exploitable (NEW-01) and mirrored across two keys (INS-02).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Neutral baseline 50, bounded 0..100 | `reputation.ts#DEFAULT_REPUTATION_SCORE:65`, `#REPUTATION_MIN/MAX:77-79`, `#clampScore:528-535` | source-verified |
| Bands and multipliers | `reputation.ts#reputationBand:93-100`, `#reputationPriceMultiplier:103-106` (`0.95 + score/1000`), `#reputationTermsMultiplier:109-111`, `#reputationServiceFeeMultiplier:119-121` | source-verified |
| Persisted standing read, never caller label | `reputation.ts#getInputSupplierReputationScore:372-381`; `input-market.ts:686-690`; `market-input-quote.ts:76-81` | source-verified |
| Availability scales with persisted standing | `input-market.ts#inputAvailability:176-183`, callers `input-market.ts:693` and `market-input-quote.ts:148` both pass `supplierScore/100` | source-verified |
| Price scaled by service-fee multiplier | `input-market.ts:798-803`; quote `market-input-quote.ts:130-133`; multiplier = `2 − priceMultiplier` → 1.0 at 50, 0.95 at 100 | source-verified |
| Standing written through one authority | `reputation.ts#recordInputSupplierStanding:390-420`; `input-supplier-standing.ts:29-34` (+2 / +1), `input-market.ts:462` (−1 on cancel) | source-verified |
| Dual-key mirror | `reputation.ts:413-419` writes per-id and legacy; `reputationReport:460-490` publishes both → INS-02 | source-verified |
| `adjustReputation` bounded and non-forged | `reputation.ts:196-249` (finite delta, clamp, time stamp), no public score/band argument | source-verified |
| Other writers use the same graph | `recordCommunityReputation:444-458` (`neighbour:<id>`), `recordViolationReputation:277-300` (regulator), `recordWelfareReputation:423-441` (processor), `landlordReputationKey:161-177` (lease) | source-verified |
| Spatial seam scope | Input purchase reads only standing, stock, shocks and macro terms (`input-market.ts:682-803`); neighbour spatial flags (`drift`, water setback, donation) live in `community.ts`/`water-rights.ts` and are not part of this counterparty | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `order_input` (as stage 1) is the only input-purchase action; `get_input_market` is the quote read. Neither exposes a score, band, multiplier or price argument to the caller.
- **Registration and availability predicate.** One `order_input` entry in `inputs.ts#inputsToolEntries` (order 51, `inputs`, M/A/E); one `get_input_market` entry in `markets.ts` (order 74, `markets`, `*`); `availableToolsForState:1054-1088`.
- **Handler.** `inputs.ts:165-486` resolves catalog supplier and calls `placeInputOrder`; it does not reinterpret or accept any standing input.
- **Engine mutation.** `placeInputOrder:596-1024`: `supplierKey = inputSupplierReputationKey(supplier.id)` (:686), `supplierScore = getInputSupplierReputationScore(state, supplier.id)` (:687), `supplierStandingFactor = score/100` (:688), `supplierStandingPriceMultiplier = reputationServiceFeeMultiplier(score)` (:689-690); availability at :691-704; final unit price at :798-803. Data echoes `supplierStandingKey`, `supplierStandingScore`, `supplierStandingPriceMultiplier`, `supplierStandingDelta` (:992-995).
- **Scheduler/Night caller.** Delivery at `market-system.ts:987` (`deliverDueInputOrders`), no standing write; `tick.ts#runTick:83-120`.
- **Persisted state and invariants.** `state.reputation.counterparties[<key>]` records `{score, defaults, violations, lastUpdateYearIndex, lastUpdateDay, lastReason}`; bounds at `invariants-community.ts:200-232`; reload at `invariants-standing-reload.ts:22-97`.
- **Observation/alert.** `Observation.reputation` rows (`observe-views.ts:5412-5426`); price multiplier only on `get_input_market` (`market-input-quote.ts:192`) → INS-01.
- **Ledger/NAV settlement.** Input cost is the standing-adjusted `costCents` posted at :921-933; NAV sees the prepaid→inventory transition through `computeNav:1032`. The reputation score itself is intentionally not an NAV asset (`scoring.ts` uses only landlord standing at :655-660).
- **Exact source symbols.** `engine/reputation.ts#DEFAULT_REPUTATION_SCORE`, `#reputationBand`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier`, `#adjustReputation`, `#getInputSupplierReputationScore`, `#recordInputSupplierStanding`; `engine/input-market.ts#inputAvailability`, `#placeInputOrder`; `tools/registry/market-input-quote.ts#inputMarketQuote`.
- **Evidence class.** source-verified; runtime not re-probed.

## Assessment

- Effective: **Pass** for the core mechanic — a higher persisted supplier score lowers the actual unit price and raises fillable quantity, and no caller label can substitute.
- `reputationTermsMultiplier` is a live authority elsewhere (buyer-standing, elevator, credit, consultation) but is not applied to the input purchase; the input path uses the service-fee multiplier, which satisfies the stage's "price, terms or service fees" wording.
- Defects: NEW-01 (High) makes the standing value itself corruptible; INS-02 (Medium) means one supplier's activity is mirrored into two persisted keys and published twice.
