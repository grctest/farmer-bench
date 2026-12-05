# Verification — contract/derivatives marketer (35)

Seed/rulesetId/opening scenario: not re-probed. Horizon 365d. No tests/lint/scripts/provider run (hard constraints); claims are source-verified traces. The L35-C1 mint is proven by source arithmetic over catalog constants and handler code paths; runtime execution would be required to observe it live and was prohibited.

## Documents read (§1, selective offsets where noted)

- Prompt `prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md` (full).
- `README.md`, `CHANGELOG.md` (1-48) — shared with audit 34.
- `lat.md/marketing-channels.md` (full), `lat.md/events-markets.md` (full), `lat.md/enterprise-economics.md` Options and negotiation § (43-62) + lending §, `lat.md/community-welfare.md` (1-40, standing/reputation intro), `lat.md/finance.md` + `finance-night.md` (full, via audit 34 reads this session), `lat.md/scoring.md` (1-60), `lat.md/invariants.md` (1-45), `lat.md/tool-domains.md` (1-60), `lat.md/tool-plumbing.md` (49-60).
- `lat.md/tool-catalog.md`: targeted greps exceeded wrapper limits on long lines (same limitation as audit 34); catalog claims rest on registry source.
- Prompt-named `agent-readiness.md` / `remediation-state.md` / `code-quality-improvements.md` / `navigation.md`: absent from `lat.md/` listing (verified in audit 34). `lat_locate`/`lat_section` returned no sections — direct reads used.

## Source traced (exact symbols)

Registry: `tools/registry/markets.ts#marketsToolEntries` (sign_marketing_contract, price_hta, futures open/close/deposit_futures_margin), `tools/registry/advanced-systems.ts` (get_options, open_option, settle_option, roll_forward_contract, roll_futures, cancel_forward_contract, claim_force_majeure), `tools/registry/market-channels.ts#appeal_contract_default/#get_market_standing`, `tools/registry/market-rhythm.ts#manage_markets`, `tools/registry/info-economy.ts#record/get_marketing_plan/#submit_forecast/#get_forecast_calibration`, `tools/registry/observe.ts#get_market_prices`, `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, shared dispatcher/registry/validation path (audit 34).

Engine: `engine/marketing-contracts.ts#signForwardContract/#forwardOfferPriceCents/#priceHtaContract/#settleDueForwardContracts/#settleDueCollections/#contractRollOutcome/#contractCancelOutcome/#buyerDefaultKey/#clearBuyerDefaultMarkers/#appealEvidenceSatisfied/#restoreDefaultReputation/#fileForceMajeureRecord/#forceMajeureClaimStatus`; `engine/calibrated-finance.ts#FORWARD_TERM_BANDS/#CONTRACT_FEE_BANDS`; `engine/options.ts#openOptionPosition/#optionPremiumCentsPerUnit/#quoteOptionPremiumCents/#optionMarginCents/#optionIntrinsicValueCents/#optionTimeValueCents/#shouldExerciseOption/#settleOptionPosition/#optionSettlementCashFlowCents/#optionExpired/#optionMarginCallCents`; `engine/market-system.ts#createMarketSystem (settle/mark/margin Night order)/#futuresSettlementEntries/#depositFuturesMargin/#enforceFuturesMaintenance/#markOptionsToMarket/#postOptionMarginCalls/#futuresMaintenanceFloorCents`; `engine/financial-lifecycle.ts#advanceFinancialLifecycles` (option auto-settle); `engine/market-rhythm.ts#advanceMarketRhythmNight/#enableMarketRhythm/#cashBidCents`; `engine/marketing-plan.ts#createMarketingPlanRecord/#evaluateMarketingPlan/#createForecastSubmission/#forecastCalibrationReport/#marketClosesForDay`; `engine/markets.ts#ForwardMarketingContract/#sellSpotLot/#spotQuoteForLot/#FUTURES_INITIAL_MARGIN_RATE`; `engine/negotiation.ts#createNegotiationSession/#submitNegotiationOffer`; catalog `catalog/data/options/contracts.json`.

Greps verifying absence/writers: `buyerDefaultKey|buyer_default:` (single writer), `lienSaleGuard` caller list (audit 34, reused), `optionExpired` (lifecycle only), `reservationPriceCents` in registry (no tool returns it), all prompt §4 symbols exist at named owners.

## Limits

- Runtime dispatch/Night/prompts not re-probed; L35-C1 quantification uses catalog premium 4% / margin 15% (corn) — other contracts 5%/18% analogous.
- Per-tool JSON fallback entries not individually extracted (TS handler-keys verified for options via CROSS_CUTTING_HANDLER_ARG_KEYS in audit 34: open_option/settle_option/roll_forward_contract keys admitted).
- Sale-parity: contract outlet checked directly; specialty/direct outlets not exhaustively re-traced beyond lat + guard greps.
- No files modified outside this folder.
