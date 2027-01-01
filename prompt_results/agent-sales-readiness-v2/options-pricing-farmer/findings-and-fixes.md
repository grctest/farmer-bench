# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/sales-prompts/11-options-pricing-farmer.md`.

Method: source trace plus a fixed-seed (`seed: '1'`) dispatcher probe and two helper probes, all recorded in [verification.md](verification.md). Evidence classes: `source-verified`, `runtime-dispatcher-probed`, `helper-probed`.

## Severity-ranked findings

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | High | `get_option_contracts` never returns a live option quote or resolved run-day expiry: its handler reads `cropId`/`crop` and `daysRemaining`, but the registry exposes none of those keys, so they are `VALIDATION_ERROR`; the accepted `contract_id` and `days` keys are ignored. | Probe `CONTRACTS_NO_ARGS`, `CONTRACTS_ARG_TRY`; `src/farmbench/tools/registry/quotes.ts#getOptionContracts` lines 213-278; `input-schema-fallbacks.ts` has no `get_option_contracts` arg entry | Register `cropId`/`crop`/`crop_id`, `daysRemaining`, `strikeCentsPerUnit` in `TOOL_ARG_KEYS_BY_NAME` (or give `getOptionContracts` an explicit `inputSchema`); default the crop from `contract.underlying_crop_id` and derive `daysRemaining` from `optionContractExpirySeries`; return `expiresYearIndex` and resolved `expiresDay` (run day). |
| F-02 | High | Quote and mark use incompatible time-value bases and terms. `quoteOptionPremiumCents` builds time value from the catalog floor over a synthetic 365-day term, while `optionTimeValueCents` builds it from the full premium over the real term. A 100-unit long call opened at 63c/unit marks at 72.6c/unit immediately. | Probe `OPEN_LONG`: `premiumCentsPerUnit: 63`, `perUnitMarkAtOpen: 72.6`, `markVsPremiumCents: 960`, `navDeltaFromOpenCents: 955`; deep-ITM helper probe in [verification.md](verification.md) (`premium 345`, `markedValueCents 4090` vs `3450` paid); `engine/options.ts#quoteOptionPremiumCents` lines 95-112 vs `#optionTimeValueCents` lines 318-350 | Make one time-value authority: compute a per-unit time value at open (e.g. from the catalog floor and the contract's actual listed term), store it on the position (new optional field) or pass the contract floor into the mark, decay it by `sqrt(remaining / listedTerm)`, and have both `quoteOptionPremiumCents` and `optionMarkValueCents` use that same basis. Update the `openOptionPosition` test and add a `markAtOpen === quote` assertion. |
| F-03 | Medium | `optionMarginCallCents` ignores option `kind`: maintenance is `underlyingPrice × quantity × rate` for both calls and puts, so a short put is called as the underlying rises (moving out of the money) and receives no call as it deepens in the money. | Helper probe `SHORT_PUT_MARGIN_DIRECTION`: short 800 put, posted margin 12,000c, margin call 0c at underlying 300 (intrinsic -50,000c) and 6,000c at underlying 900 (intrinsic 0c); `engine/options.ts#optionMarginCallCents` lines 541-575; live callers `market-system.ts#postOptionMarginCalls` and `financial-lifecycle.ts#advanceFinancialLifecycles` | Make the maintenance requirement kind-aware (for calls base on underlying; for puts base on strike or mark-based exposure), factor it through a single helper, and have `get_options`'s `maintenanceRequiredCents` call the same helper instead of duplicating the underlying × rate formula. |
| F-04 | Medium | `sales.marketPositions` is pruned from the default observation under the 900-character sales budget. Open options and margin-call state are therefore absent from the briefed view even while a margin call is due; only the `OPTION_MARGIN_CALL` notice survives. | Probe `OBSERVATION_AFTER_MARGIN_CALL`: `hasMarketPositionsInSales: false` with two open positions and a 3,240c margin call; `engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` lines 119-144 puts `marketPositions` nearly last and `#SALES_SLICE_FLOOR` lines 153-156 omits it; `engine/observe-views.ts#buildSalesObservationSlices` lines 1839-1848 | Reserve a compact floor entry for open market positions (e.g. `optionsOpen`, `openOptionsMarkCents`, `marginCallCentsDue`), or move the slice ahead of prune-able rows and add an `optionsSummary` with the enabling tool `get_options`. Add a regression test with an open short option and assert the observation carries a call indicator. |
| F-05 | Low | Two accepted option-tool arguments are silently ignored, violating the repo's ignored-argument policy: `open_option` accepts `daysRemaining` (and other common keys) but neither reads nor echoes it; `get_option_contracts` accepts `contract_id` and `days` but its handler ignores both. | Probe `CONTRACTS_ARG_TRY` (`contract_id` / `days` return OK, 4 unchanged rows), `OPEN_SHORT` (`ignoredArgs` omits the supplied `daysRemaining`); `lat.md/tool-domains.md#Ignored argument policy`; `src/farmbench/tools/input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS` / `AUDITED_TOOL_ARG_KEYS`; `quotes.ts#getOptionContracts` | Either honour these keys (use `daysRemaining` only as an echo, or drop it from `open_option`'s accepted surface; filter `get_option_contracts` rows by `contract_id` and use `days` as the default horizon) or add them to `ignoredArgs`; record the disposition in `AUDITED_TOOL_ARG_KEYS` so `scripts/check-ignored-args.ts` stays green. |

## Findings detail

### F-01 — The pre-trade option quote surface is unreachable

- Docs contract: `lat.md/enterprise-economics.md#Options and negotiation` and `lat.md/catalog-domains.md#Water, sensors, and contracts` describe `get_option_contracts` as a read-only quote view and `lat.md/tools.md` names it as the discovery tool for options.
- Source: `src/farmbench/tools/registry/quotes.ts` `getOptionContracts` reads `stringArgAny(input, 'cropId', 'crop')` and `numberArg(input, 'daysRemaining', 30)` (lines 225-251). The registry's generated fallback schema for `get_option_contracts` contains only the generic keys `contract_id`, `days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`; none of the keys the handler reads exist. `src/farmbench/tools/input-schema-fallbacks.ts` has no `get_option_contracts` entry.
- Probe (`seed: '1'`): `CONTRACTS_NO_ARGS` returns `quotedPremiumCentsPerUnit === catalogFloorCentsPerUnit` (16/16, 45/45, 18/18) and calendar date `[11, 20]`; `CONTRACTS_ARG_TRY` with `cropId`, `crop`, or `crop_id` returns `VALIDATION_ERROR` ("must NOT have additional properties"); `contract_id` and `days` return OK but with the same four rows.
- Impact for the persona: an agent cannot see intrinsic + time value, or the run-day expiry (probe `cornDecExpiryRunDay: 265`), without first mutating state through `open_option`.
- Fix: add the handler keys to the schema (or define an explicit schema on the entry), fall back to `contract.underlying_crop_id` when no crop is passed, derive days from `optionContractExpirySeries(contract, clock.yearIndex, clock.day)`, and expose the resolved `expiresYearIndex`/`expiresDay`. Regression: a `cropId: 'corn'` call returns a quote above catalog floor and run-day expiry; an unknown crop returns `UNKNOWN_ID` rather than a silent floor.

### F-02 — Quote and mark value time differently

- Docs contract: `lat.md/enterprise-economics.md#Options and negotiation` promises `optionPremiumCentsPerUnit` is intrinsic plus sqrt-of-time over the catalog floor, and `optionMarkValueCents` marks the same position nightly.
- Source: `engine/options.ts#quoteOptionPremiumCents` calls `optionTimeValueCents` with a synthetic 365-day position whose `premiumCentsPerUnit` is `catalogFloor` and `day = 365 - daysRemaining` (lines 95-112). `optionTimeValueCents` (lines 318-350) multiplies `position.premiumCentsPerUnit` by `sqrt(remaining / totalDays)` and `volatilityPct/100`. So on entry the quote uses the catalog floor (16c) and a 364-day denominator while the position mark uses the full premium (63c) and the contract's actual term (264 days).
- Probe (`seed: '1'`): `OPEN_LONG` at spot 460 and strike 400 quotes 63c/unit (intrinsic 60c + time 3c, floor 16c), but `get_options` immediately reports `markValueCents: 7260` (72.6c/unit) for a 100-unit long; `markVsPremiumCents: 960`, `navDeltaFromOpenCents: 955` (net of the 5c exchange fee). The auxiliary seed-1 deep-ITM probe confirmed the same mechanism at scale: premium 345c/unit (340 intrinsic + 5 time), marked value 4090c for 10 units (69c/unit of "time").
- Impact: opening a long option creates instant unrealized NAV; opening a short creates an instant liability; the quote and the mark an agent sees are not the same model.
- Fix: one time-value authority. Compute the time value per unit once at open from a stable base (for example the catalog floor or a single volatility model) over the contract's listed term, store it on `OptionsPositionState` (optional field), decay with `sqrt(remaining / listedTerm)`, and have the mark and quote use that same stored/derived base. Add the regression assertion `optionMarkValueCents(opened position, entryClose, y, d) === premiumPaid` (or, if the quote intentionally floors at catalog, both sides must include the same floor).

### F-03 — Upstream margin maintenance is not option-kind aware

- Docs contract: `lat.md/enterprise-economics.md#Options and negotiation` says `OPTION_MAINTENANCE_MARGIN_RATE` (0.2) is set above the posted 15–18% margin so a modest adverse move triggers a call.
- Source: `engine/options.ts#optionMarginCallCents` (lines 541-575) computes `required = round(underlyingPriceCents * quantity * maintenancePct / 100)` without reading `position.kind`. Live callers: `engine/market-system.ts#postOptionMarginCalls` (lines 2421-2480) and `engine/financial-lifecycle.ts#advanceFinancialLifecycles` (lines 146-210). The display path `advanced-systems.ts#get_options` repeats the same underlying × rate formula for `maintenanceRequiredCents` / `marginCallCents` (lines 287-301).
- Probe (`SHORT_PUT_MARGIN_DIRECTION`): a short 800-strike put on 100 units posts 12,000c margin. At underlying 300 (short intrinsic -50,000c) the call is 0c; at underlying 900 (short intrinsic 0c) the call is 6,000c. The "adverse" move produces no call and the favourable move produces one.
- Fix: make maintenance kind-aware: for short calls use the call's exposure basis (underlying or max(underlying, strike)); for short puts use the put's risk basis (e.g. strike or `strike - underlying` plus premium). Centralize the computation so `postOptionMarginCalls`, `advanceFinancialLifecycles`, and `get_options` all call the same function. Add tests for both call and put directions.

### F-04 — Open options are pruned from the default observation

- Docs contract: `lat.md/tools.md` presents the observation as the agent's per-round grounding view; `lat.md/finance.md` says `nightlyPositionMarks` reports open option positions, and `lat.md/tools.md` says opportunities name enabling tools.
- Source: `engine/observe-views.ts#buildSalesObservationSlices` sets `slices.marketPositions` when futures or options exist (lines 1839-1848), but `engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` is 900 (line 116) and `SALES_SLICE_PRUNE_ORDER` (lines 119-144) places `marketPositions` next-to-last, after `saleableLots`; `SALES_SLICE_FLOOR` (lines 153-156) includes `saleableLots` and not `marketPositions`.
- Probe (`seed: '1'`): `OBSERVATION_AFTER_MARGIN_CALL` shows `salesKeys: ["saleableLots","gradeDiscountLadder","assetSales","elevator"]`, `hasMarketPositionsInSales: false`, while two open positions exist and a 3,240c margin call was posted. The notice `NOTICE-OPTION-MARGIN-0-1` with `enablingTool: "get_options"` does survive in `notices`.
- Fix: give open market positions a floor indicator (for example `optionsOpen` / `optionMarginCallsDue` and `enablingTool: "get_options"`), or move `marketPositions` before the trim-able rows (e.g. ahead of `culls`) while keeping the budget cap. Regression: open a short option, run one night, assert the default observation carries an option/margin indicator and `get_options` is reachable.

### F-05 — Accepted option arguments are silently ignored

- Docs contract: `lat.md/tool-domains.md#Ignored argument policy` says every declared tool argument is honoured, echoed, or rejected with `unsupportedArgs`; no argument may be silently ignored.
- Source: `input-schema-fallbacks.ts` injects common keys into generated schemas; the `open_option` provider schema includes `daysRemaining` (verified by schema dump), but `advanced-systems.ts#openOptionTool`'s `ignoredArgs` list only covers `IGNORED_SALE_PRICE_ARGS`, `floorPriceCentsPerUnit`, `volatilityPct` and `exercise`. `quotes.ts#getOptionContracts` accepts `contract_id` and `days` through the fallback but does not read or filter by them.
- Probe (`seed: '1'`): `CONTRACTS_ARG_TRY` with `contract_id: "opt-corn-call-dec"` and `days: 30` returns OK with all four rows unchanged; `OPEN_SHORT` with an explicit `daysRemaining` (auxiliary) does not echo it in `ignoredArgs`.
- Fix: add these keys to `AUDITED_TOOL_ARG_KEYS` with an `echoed` or `unsupported` disposition, or honour them (filter by contract id; use `days` as the quote horizon). Remove anything genuinely meaningless from the accepted surface. Add the parity assertion to the existing schema tests.

## Passing seams recorded (no defect)

- `optionTimeValueCents` does contain a real square-root-of-time factor (`Math.sqrt(remaining / totalDays)`), non-negative, with long/short sign and quantity scaling.
- `markOptionsToMarket` is wired into the market system's Night pass and persists `markPriceCents` / `markDay` from the engine close; `openPositionMarkToMarketCents` feeds the signed `margin` NAV bucket.
- `postOptionMarginCalls` posts a real `margin` debit / `cash` credit and a notice; `finish` of a short releases the accumulated margin once at expiry.
- `settleOptionPosition` and `optionSettlementCashFlowCents` do not pay premium twice at expiry; manual short settlement is refused before `optionExpired`.
- Caller-supplied `underlyingPriceCents`, `exercise`, `volatilityPct` and `floorPriceCentsPerUnit` on `open_option`, and `underlyingPriceCents` / `exercise` on `settle_option`, are ignored and echoed; `premiumCentsPerUnit`/`markPriceCents`/`priceCents` are rejected by the closed schema.
- Every helper named by the prompt docs has a live caller in `src/farmbench` (verified by identifier search): `optionPremiumCentsPerUnit` → `openOptionPosition`/`optionPremiumTotalCents`; `optionIntrinsicValueCents`/`optionTimeValueCents`/`optionMarkValueCents`/`optionNightMark` → `market-system`, `observe-views`, `get_options`; `optionMarginCents`/`optionMarginCallCents`/`settleOptionPosition`/`optionSettlementCashFlowCents`/`optionExpired`/`optionInTheMoney`/`shouldExerciseOption` → `advanced-systems` and `financial-lifecycle`.

## Regression expectations

- Positive: open long and short positions, assert quote == mark at entry (after F-02), assert nightly marks track the close, assert margin calls post and release, assert expiry auto-settles to a balanced ledger.
- Negative: forged price args are rejected or echoed; short early settlement returns `PRECONDITION_FAILED`; a short put deep ITM receives a margin call after F-03; a `cropId` quote request returns a live quote after F-01.

## Implementation status (2026-12-31)

All five findings are resolved and verified against the current tree. Regression
suite: `tests/unit/agent-sales-readiness-v2-options-pricing-farmer.test.ts`
(10 tests, 53 assertions, all passing). Seed-1 dispatcher probe re-run in
single-seed/no-clock-advance form (`/tmp/probe-final-options.ts`).

| Id | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry.ts` (`PER_TOOL_READ_ARG_EXTRA_KEYS['get_option_contracts']`); `src/farmbench/tools/registry/quotes.ts#getOptionContracts` | Test `get_option_contracts accepts crop, contract, strike and horizon arguments` and `pre-trade quote equals the premium open_option charges`; probe `F01_QUOTE` (`quotedPremiumCentsPerUnit: 63`, `expiresDay: 265`, `listedSeries`) and `F01_OPEN` (`premiumCentsPerUnit: 63`) | `get_option_contracts` now defaults the quote crop to each contract's own `underlying_crop_id`, filters rows by `cropId`/`crop`/`crop_id` and `contract_id`, honours `days`/`daysRemaining` as a capped what-if horizon, honours `strikeCentsPerUnit`, and returns resolved run-day `expiresYearIndex`/`expiresDay` plus `listedSeries`. Calendar expiry day-of-month moves to `expiryDay`. Unknown crop returns the public `NOT_FOUND` code; unknown contract returns `UNKNOWN_CONTRACT`. |
| F-02 | High | Implemented and verified | `src/farmbench/engine/options.ts#quoteOptionPremiumCents` (new `termDays` argument), `#optionPremiumCentsPerUnit`, `#openOptionPosition` (stores `entryTimeValueCentsPerUnit`), `#optionTimeValueCents`; `src/farmbench/engine/state/advanced-systems-state.ts` interface augmented from `options.ts` | Tests `entry mark equals the entry premium and decays to zero at expiry` and `quoteOptionPremiumCents uses the supplied listed term`; probe `F02_MARK 315000 premium 315000` | The quote uses the contract's listed term, and the position stores the per-unit entry time value (`premium − intrinsic`). The nightly mark decays that same base by `sqrt(remaining / listedTerm)`, so the entry mark equals the entry premium and time value reaches zero at expiry. Legacy positions without the stored field keep the previous catalog-premium fallback. |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/options.ts#optionMaintenanceRequiredCents` (new), `#optionMarginCallCents`; `src/farmbench/engine/market-system.ts#optionMarkOf`; `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` (`get_options`) | Test `short put maintenance rises as the put deepens in the money` and `get_options reports the same kind-aware maintenance requirement`; probe `F03_PUT_CALLS 14000,10800,4000,4000` for underlying 300/460/800/900 | Short-option maintenance requirement is `(strike + intrinsic) × quantity × maintenancePct / 100`, direction-correct for calls and puts. `optionMarginCallCents`, `optionMarkOf`'s `marginFloorCents` and `get_options`'s `maintenanceRequiredCents` all call the one helper. |
| F-04 | Medium | Implemented and verified (already present in tree; regression test added) | `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_FLOOR` includes `marketPositions`, budget 12,000); `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | Test `default observation carries open option market positions`; probe `F04_HAS_MARKET_POSITIONS true 1`; clock-advanced probe earlier showed `sales.marketPositions` with open short option, `marginFloorCents: 461000` and the `OPTION_MARGIN_CALL` notice with `enablingTool: get_options` | None. |
| F-05 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (exposed read args); `src/farmbench/tools/registry/quotes.ts#getOptionContracts` (honours `contract_id`/`days`/`daysRemaining`) | Tests `open_option rejects the unhonoured daysRemaining argument at the schema` and `get_option_contracts advertises its handler keys and honours days/contract_id`; probe `F05_OPEN_DAYS_REJECTED VALIDATION_ERROR ["daysRemaining"]`, `F05_CONTRACTS_DAYS OK 1 60` | `open_option` no longer accepts `daysRemaining` at all (closed schema `additionalProperties: false` reports it in `unsupportedArgs`). `get_option_contracts` now honours `contract_id` and `days`. |

### Extra verification added

- `tests/unit/agent-sales-readiness-v2-options-pricing-farmer.test.ts` includes
  `expiry auto-settlement closes the short and releases margin balanced`, which
  runs `advanceFinancialLifecycles` at expiry and asserts the short settles to
  `exercised`, margin returns to 0, no margin call is emitted and the ledger
  stays balanced.
- `lat.md/enterprise-economics.md#Options and negotiation` now documents the
  shared entry time value, the listed-term quote and the kind-aware maintenance
  formula. `lat check` reports no new errors for these changes (the pre-existing
  301-error baseline is unchanged; the only enterprise-economics error is the
  pre-existing `MAX_IP_PREMIUM_CENTS_PER_BU` link on line 43).

### Golden/reference artifact impact

No option golden hash was regenerated. The repository's golden canaries do not
trade options, so `tests/golden/*` is unaffected. Any downstream scripted-year
reference that opens an option would change its option premium, mark and short
margin fields because of the intentional F-01/F-02/F-03 behavior changes; those
artifacts were intentionally left untouched per the task guardrails.
