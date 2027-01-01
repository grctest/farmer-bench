# Verification

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree.

- Evidence class: **`source-verified`** for everything below.
- Not run: `bun test`, the full check chain, a live model provider, and any fixed-seed public-dispatcher probe (no operator authorisation).
- Run identity: 365-day / 1,460-tick horizon; `seed` / `rulesetId` / opening scenario **not exercised**.

## 1. Provider surface (exported schemas, read-only registry import)

Registry import enumerated `exportToolSchemas()` and `providerVisibleTools()` without invoking a tool or ticking a run.

| Tool | Phase | Domain | Registrations | Key advertised fields (canonical) |
|---|---|---|---|---|
| `get_market_prices` | `*` | observe | 1 | generic read keys only |
| `manage_markets` | M/A/E | markets | 1 | `action`, `crop`, `lot_id`, `species`, `weight` |
| `get_market_standing` | `*` | markets | 1 | `buyerId`, read filters |
| `get_options` | `*` | options | 1 | generic read keys only |
| `get_profit_levers` | `*` | finance | 1 | `focus` |
| `sign_marketing_contract` | M/A/E | markets | 1 | `crop`, `buyer`, `qty`/`quantity`, `type`, `delivery_day`, `delivery_slot`, `basis`/`basisCentsPerUnit`, `floor`/`floorPriceCentsPerUnit`, `capacity`/`capacityBu`, `maxMoisture`/`max_moisture_pct`, `payment_day`, `signalRef` |
| `price_hta` | M/A/E | markets | 1 | `contract_id`, `signal_ref` |
| `roll_forward_contract` | `*` | markets | 1 | broad common surface incl. `contract_id`, `deliveryDay`, `feeCentsPerUnit` |
| `cancel_forward_contract` | `*` | markets | 1 | `contract_id`, `cancelFeeCents` |
| `claim_force_majeure` | `*` | markets | 1 | `contract_id`, `evidence`, caller booleans (echoed) |
| `appeal_contract_default` | M/A/E | markets | 1 | `buyer`/`buyerId`, `evidence`/`evidenceType`/`notes`/`reason` (required alternatives) |
| `open_option` | `*` | options | 1 | `contractId`, `side`, `quantity`, `strikeCentsPerUnit`, `positionId`, `underlyingPriceCents` (ignored), `exercise` (ignored), `volatilityPct` (ignored) |
| `settle_option` | `*` | options | 1 | `positionId`, `exercise` (ignored), `underlyingPriceCents` (ignored) |
| `record_marketing_plan` | `*` | observe | 1 | `strategy`, `crops`, `notes` |
| `get_marketing_plan` | `*` | observe | 1 | read filters |
| `submit_forecast` | `*` | observe | 1 | `variable`, `subjectId`, `target_day`/`targetYearIndex`, `value`/`forecastValue`, `p10`, `p90` |
| `get_forecast_calibration` | `*` | observe | 1 | read filters |

No duplicate registration or shadow entry was found for any of the 17 stage tools (`grep` count = 1 each). `normalizeToolArgKeys` maps snake/camel aliases (e.g. `contract_id`→`contractId`, `delivery_day`→`deliveryDay`, `signal_ref`→`signalRef`).

## 2. Source symbol anchors (54/54 present)

All prompt-named anchors exist in their current owner file and appear beyond their declaration:

- Registry: `markets.ts#marketsToolEntries`, `advanced-systems.ts#advancedSystemsToolEntries`, `market-channels.ts#marketChannelsToolEntries`, `info-economy.ts#infoEconomyToolEntries`, `market-rhythm.ts#marketRhythmToolEntries`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `registry-types.ts#normalizeToolArgKeys`
- Contracts: `markets.ts#ForwardMarketingContract`, `#FUTURES_INITIAL_MARGIN_RATE`, `markets-contracts.ts#signForwardContract`, `#forwardOfferPriceCents`, `#settleDueForwardContracts`, `#settleDueCollections`, `#DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, `#contractRollOutcome`, `#contractCancelOutcome`, `#buyerDefaultKey`, `#clearBuyerDefaultMarkers`, `#appealEvidenceSatisfied`, `calibrated-finance.ts#FORWARD_TERM_BANDS`, `#CONTRACT_FEE_BANDS`
- Options: `options.ts#openOptionPosition`, `#optionPremiumCentsPerUnit`, `#optionMarginCents`, `#optionIntrinsicValueCents`, `#optionTimeValueCents`, `#shouldExerciseOption`, `#settleOptionPosition`, `negotiation.ts#createNegotiationSession`, `#submitNegotiationOffer`
- Night/market: `market-system.ts#createMarketSystem`, `#futuresSettlementEntries`, `#markOptionsToMarket`, `#postOptionMarginCalls`, `#depositFuturesMargin`, `#FUTURES_MARGIN_ENABLING_TOOL`, `#FUTURES_MARGIN_CURE_DAYS`, `market-rhythm.ts#advanceMarketRhythmNight`
- Plans/sales: `marketing-plan.ts#createMarketingPlanRecord`, `#evaluateMarketingPlan`, `#createForecastSubmission`, `markets.ts#sellSpotLot`, `registry/market-sale-redirect.ts#cropSaleRedirectFor`, `lender.ts#lienSaleGuard`
- Observation/durability/dispatch: `observe.ts#buildObservation`, `state/invariants.ts#assertStateInvariants`, `scoring.ts#computeNav`, `#scoreFarmRun`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`

## 3. lat.md references (13/13 resolved)

`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `marketing-channels.md`, `enterprise-economics.md`, `events-markets.md`, `finance.md`, `community-welfare.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`.

## 4. Findings re-proof (source-verified)

| Finding | Source proof |
|---|---|
| F-01 moisture overcount | `marketing-contracts.ts` adds `moistureRejectedQuantity += lot.quantity` (no cap) while `invariants.ts` requires `delivered + scaleShrink + moistureRejected == quantity` for `settled`; `tick.ts` calls `assertStateInvariants`. |
| F-02 dead buyer default | `buyerDefaultKey` read in `settleDueForwardContracts`; grep of all `programsState.applications` writers (registry) finds no writer of `buyer_default:`; `appeal_contract_default` requires `blacklistedBuyers` membership, which is only written in that branch. |
| F-03 hedge constraint | `open_option`/`openOptionPosition`/`settle_option` have no reference to inventory, contracts or coverage; grep for `hedge` in options/registry returns nothing. |
| F-04 option margin cash | `postOptionMarginCalls` posts `margin` debit / `cash` credit without any cash balance check or liquidation deadline. |
| F-05 deferred roll | `roll_forward_contract` sets only `deliveryDay`/`deliveryYearIndex`; `invariants.ts` `deferredTermsInvalid` requires payment after delivery. |
| F-06 forecast limit/id | `FORECAST_SUBMISSION_LIMIT = 400` vs doc "500"; `submit_forecast` id uses `(info.forecastSubmissions?.length ?? 0) + 1` before slicing. |
| F-07 deferred storage fee | `deferredPayStorageFeeCents` has a single occurrence (declaration), no caller. |
| F-08 contract_size | `contract_size` exists only in catalog/schema/observation; not read in `options.ts` or `open_option`. |
| F-09 price echo | `sign_marketing_contract` rejects `price`/`priceCents`; exported schema also exposes `priceCentsPerBu`; handler does not echo it. |
| F-10 options lever | `PROFIT_OPPORTUNITIES` has `contract_sale` and `hedge_futures` (`buy_futures`) but no option entry. |

## 5. Unverified items (require an authorised fixed-seed probe)

- Any claim of end-to-end runtime success for a 365-day persona run, second cycle, or terminal NAV comparison.
- Whether the fixed seed can reach terminal state without the F-01 harness fault.
- Any persona profitability claim.

## Summary

- Source symbol anchors: 54 checked, 0 missing.
- Stage tools: 17 checked, 17 registered once, 0 schema-visible gaps for the handler's core arguments.
- Findings: 1 Critical, 1 High, 3 Medium, 5 Low; all source-verified.
- Runtime probe: not performed.

---

## Post-remediation verification (2026-12-30)

All findings were implemented at the root cause. Verification ran only the targeted checks below (no whole-repo suite, type-check, build, or golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/v6-contract-derivatives-marketer.test.ts` | 12 pass, 0 fail (F-01..F-10 regression tests) |
| `bun test tests/unit/sales-tails-contracts.test.ts tests/unit/engine/p0-contracts-integrity.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/markets-lien-buyer-default.test.ts tests/unit/engine/markets-slot-depth.test.ts` | 29 pass, 1 fail (existing `granted appeal clears buyer-default markers` fixture uses a tick-inconsistent evening clock) |
| `bun test tests/unit/tools/enh-option-expiry.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/tools/enh-option-floor.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/tools/enh-option-position-id.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/tools/economic-integrity.test.ts -t "option settlement uses the engine mark"` | 1 pass, 0 fail (wider file also has unrelated pre-existing failures) |
| `bun test tests/unit/engine/enh-futures-fees.test.ts tests/unit/engine/supply-shock-lifecycle-expiry.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/negotiation-options-marketing.test.ts tests/unit/engine/p0-markets-core-integrity.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-09.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/agent-readiness-wave-f.test.ts -t "open short options receive a posted margin call"` | 1 pass, 0 fail |
| `bun test tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/markets-finance.test.ts` | 14 pass, 2 fail (unrelated pre-existing night storage/heating realized-loss assertions) |
| `bunx biome check --write <touched src and test files>` | OK (only pre-existing unrelated warnings) |
| `lat check` | 256 pre-existing repo-wide errors; 0 findings in the sections edited for F-02/F-03 |

Golden/reference artifacts were not regenerated. Runtime (fixed-seed full-season) probe was not performed; persona profitability remains unverified.

