# Forward HTA min-price farmer — agentic readiness audit (v2)

This folder audits whether an agent playing the **four-variant forward contract** strategy — locked HTA, spot, basis spread and min-price floor with moisture gates and shortfall buybacks — can sign, price, deliver and settle each variant into real cash or receivables over a full 365-day season. It trades no options, holds no co-op equity and runs no livestock. Findings were re-derived from **current** source; v1 gaps now fixed are listed in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-v1).

## Scope and method

- Grounded in `README.md` and [[lat.md/marketing-channels]], [[lat.md/events-markets]], [[lat.md/finance]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Traced every section-4 symbol: `signForwardContract`, `settleDueForwardContracts`, `priceHtaContract`, `contractPricingType`, all four fee/penalty constants, tool registration, dispatcher/night wiring, ledger postings, receivables and standing.
- One fixed-seed (`--seed 1`) CLI probe attempted and failed three times with injected I/O errors; no runtime result is fabricated. No live model provider was used. See F-07.

## Verdict

**Partially ready.** All four variants sign, price and settle real cash/receivables with caller prices rejected, clamped floors/basis, graded moisture gates and a real shortfall payable — the suspected dead `priceHtaContract` seam is disproven — but **no committed artifact exercises a contract through a season**, and the observation surface exposes none of the variant quotes, fee bands or settlement receipts.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Forward offers are readable; fee bands, variant quotes and grade haircuts are absent from observation. |
| 2. Signing | [stage-2-signing.md](stage-2-signing.md) | All five variants persist through the dispatcher with `pricingVariant` and caller prices rejected. |
| 3. Fees | [stage-3-fees.md](stage-3-fees.md) | Premium/floor fees and calibrated roll/cancel bands now land in cash; out-of-band overrides are ignored. |
| 4. Variant pricing | [stage-4-variant-pricing.md](stage-4-variant-pricing.md) | `contractPricingType` + `priceHtaContract` drive locked/spot/spread/floor outcomes at settlement. |
| 5. Moisture gates | [stage-5-moisture-gates.md](stage-5-moisture-gates.md) | Severe-moisture and contract-max gates skip lots, but skipped grain still counts as a defaultable shortfall. |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Cash/receivable postings and line-item reconciliation are real; no receipt tool or enabling link exists. |
| 7. Shortfall | [stage-7-shortfall.md](stage-7-shortfall.md) | Shortfall now books a real `accounts_payable` buyback, lien and blacklist, priced from gross delivery. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No contract driver/artifact; prose baseline drifts from the JSON. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-08, severity-ranked, plus verified fixes and recommended order. |

## Cross-cutting facts

- `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:357-653`) persists five types with `pricingVariant` for HTA/basis/min-price (`:594-601`); `contractPricingType` (`src/farmbench/engine/markets.ts:115-119`) reads `pricingVariant ?? type`, closing the v1 invalid-state defect.
- Caller `floor`/`basis` are clamped to `FORWARD_TERM_BANDS` (`src/farmbench/engine/calibrated-finance.ts:53-56`: ±10% floor band, ±50¢/bu basis) with `ignoredArgs` reporting (`marketing-contracts.ts:499-533`); tool-level caller `price`/`priceCents` are rejected (`src/farmbench/tools/registry/markets.ts:345-363`).
- `priceHtaContract` (`marketing-contracts.ts:659-710`) writes `priceCentsPerUnit` and `htaPriced:true` (`:692-696`); `settleDueForwardContracts` (`:713-1248`) reads `contractPricingType` (`:924`) and resolves effective base price (`:925-932`), called every phase by `createMarketSystem` (`src/farmbench/engine/market-system.ts:247`). [[lat.md/finance#Ledger]]
- Shortfall is computed from `grossDeliveredQuantity` (`:1054-1057,1064-1068`) and books a two-entry `accounts_payable` buyback plus a `contract_buyback_lien` scheduled item (`:1086-1129,1178-1193`).
- `MIN_PRICE_FEE_BPS` (`:93`) is now live at `:560-563,648`; `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`:4`) is live at `:1290`; roll/cancel tools pass a fee only when positive (`src/farmbench/tools/registry/advanced-systems.ts:931-939,1071-1079`), so engine bands apply.
- `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) has no contract quote, fee-band, grade-discount or settlement-receipt view; `get_market_offers` (`observe.ts:1324`) exposes only spot/forward prices. [[lat.md/tool-catalog#Markets and logistics]]
- `docs/reference/scripted-year-baseline.json` has no contract scenario; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 while the JSON records −470,673 / +883,993 / +1,511,275. [[lat.md/validity#Publication gates]]
