# Verification and limits — futures position

## Checked (source-first)

- Design docs: all non-test `lat.md/*.md` (focused reads on `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), root `README.md`, `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/` and `deferred/` not used for status.
- Constants and math: `src/farmbench/engine/markets.ts` (lines 129–158, 165–213, 700–767) — `FUTURES_INITIAL_MARGIN_RATE`, `FUTURES_MAINTENANCE_MARGIN_RATE` + underscore aliases, `FUTURES_CARRY_BPS_PER_DAY`, `FUTURES_CONVERGENCE_DAYS`, `EXCHANGE_FEE_BPS`, `postExchangeFee`, `futuresQuoteCents`, `futuresMarkPriceCents`.
- Lifecycle: `src/farmbench/engine/market-system.ts` (lines 549–558, 1180–1244, 1248–1436, 1471–1473, 1834–1884, 1947–2098) — `futuresSettlementEntries`, `futuresMaintenanceFloorCents`, `depositFuturesMargin`, `enforceFuturesMaintenance`, `futuresMarginAssetCents`, `markFuturesToMarket`, `settleExpiredFutures`; `src/farmbench/engine/systems.ts#createStandardSystems` wires `createMarketSystem` unconditionally; `src/farmbench/engine/tick.ts#runTick` calls `assertStateInvariants` every tick.
- Tools: `src/farmbench/tools/registry/markets.ts#buy_futures/#close_position/#deposit_futures_margin`; `src/farmbench/tools/registry/quotes.ts#getFuturesCurve/#getFuturesPositions`; generated closed schemas in `src/farmbench/tools/input-schema-fallbacks.json`; alias/normalization in `src/farmbench/tools/registry-types.ts`; admission, phase index and schema export in `src/farmbench/tools/registry.ts#TOOL_BY_NAME/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`; dispatch validation and idempotency in `src/farmbench/runner/dispatcher.ts#invokeToolCore` and `src/farmbench/runner/tool-validation.ts#validateToolArgs`.
- Cross-instrument and perception: `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS/#COVENANT_CHECK_DAY/#lienSaleGuard`; `src/farmbench/engine/reputation.ts#COUNTERPARTY/#reputationPriceMultiplier/#reputationTermsMultiplier/#reputationServiceFeeMultiplier/#recordDefaultReputation/#getReputationScore`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines/#noticeEnablingTool`; `src/farmbench/engine/observe-views.ts` and `observe-views-slices.ts`; `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations`.
- Settlement/invariants: `src/farmbench/engine/ledger.ts#postLedgerEntry` (once-key + balance checks), `src/farmbench/engine/scoring.ts#computeNav` (margin asset at par; `accounts_payable` in obligations), `src/farmbench/engine/state/invariants.ts#assertUniqueIds`.
- Adjacent math named by the prompt confirmed present: `options.ts#optionPremiumCentsPerUnit/#shouldExerciseOption/#settleOptionPosition/#standingPriceFactor`, `insurance-engine.ts#createInsurancePolicy/#indemnityCents`, `negotiation.ts#createNegotiationSession`. Scope guardrail confirmed: `scoreEventResponse` is advisory and was not treated as a payout.

## Not run

- No `bun test`, check chain, CI or test harness of any kind (operator prohibition).
- No live model provider / LLM API.
- No fixed-seed dispatcher probe: no operator authorization, so runtime behavior was **not re-probed**. All current findings rely on static file/symbol evidence.
- `src/farmbench/runner/scripted.ts#futures_options_settlement` and the season/golden artifacts were read only as **committed-artifact** leads; they are not evidence that today's source behaves identically.
- No source, test, catalog, config or `lat.md/` file was modified; only the 12 report files in `prompt_results/entity-readiness/finance/futures-position/` were written.

## Evidence classes

| Class | Use in this audit |
|---|---|
| source-verified | All nine stage traces, all six findings, and all resolved-since-prior-audit confirmations |
| committed-artifact | `scripted.ts#futures_options_settlement` and CHANGELOG entries, cited only as dated leads |
| runtime-probed | none |
| historical | Prior report in this folder (FUT-A/FUT-B/FUT-C notes and prompt FUT-01..FUT-03), cross-checked against current source |

## Source-derived arithmetic (not a runtime claim)

- Initial margin = `round(round(qty × entryPrice) × 0.08)`, fee = `max(1, round(notional × 1 / 10,000))`, charged once at open and once at close/expiry.
- Settlement: for P&L ≥ 0, debits `cash = margin + P&L`, credits `margin = margin`, `other_income = P&L`; for P&L < 0, debits `marketing = -P&L`, credits `margin = margin` plus `accounts_payable = max(0, -P&L - margin)`, and `cash = max(0, margin + P&L)`. Both branches balance, so an adverse hedge cannot mint cash or throw an unbalanced-ledger error.
- Deferred quotes accrue `0.6 / 10,000 × daysToExpiry`; the mark equals spot at expiry (`remaining <= 0`), so a same-instant round trip is flat on the mark but negative after two fees, and a deferred long must beat carry plus fees. This is source arithmetic, not evidence of any seed's profitability.

## Confidence

High on FUT-04, FUT-05, FUT-06, FUT-08 and FUT-09 (direct reads of the exact lines named); medium on FUT-07 (design intent vs persisted-key choice, no economic exploit found); not verifiable on economics.
