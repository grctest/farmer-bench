# Findings and fixes

Severity: **High** = mints/loses score or blocks the documented loop; **Medium** = reachable but wrong, unobservable or uncalibrated; **Low** = provenance/schema/evidence debt.

Evidence tags follow the README: source-verified, schema-probed, function-probed, committed-artifact.

---

## F1 (High) — Open option positions are absent from NAV and terminal settlement

- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` (no option bucket), `#assembleNav`, `#navCore`, `#scoreFarmRun`, `#terminalSettlementPayout`; `src/farmbench/engine/market-system.ts#markOptionsToMarket`.
- **Live-caller chain:** `advanced-systems.ts#openOptionTool` writes cash and `options.positions` → `market-system.ts#createMarketSystem` (Night) calls `markOptionsToMarket`, persisting `markValueCents` via `options.ts#optionNightMark` → `scoreFarmRun` calls `computeNav`/`forcedLiquidationBreakdown`, whose `collectRawSums` has no `options` term. `markValueCents` is read only by display surfaces (`advanced-systems.ts#optionsTool`, `observe-views.ts#buildSalesObservationSlices`, and the dashboard's `protocol.ts` / `sessions/observation.ts` / `market-depth.tsx`); nothing values it in NAV.
- **Observed:** a short option's premium is cash in NAV, its liability is never counted, and open positions are never settled at season end. A late-season short (the expiry series rolls to next year via `options.ts#optionContractExpirySeries`) raises the terminal score by the premium. A long option is the reverse: the premium leaves NAV and the asset is never counted. `terminalSettlementPayout` has no option liquidation entry.
- **Fix:** add a NAV bucket (e.g. `optionMarkAssetCents = Σ open markValueCents`, signed, with a haircut table entry) to `RawNavSums`/`NavBreakdown` and both bases, or force-settle every open option at the terminal mark in `finalizeRun`/`terminalSettlementPayout`. Add a V6 executed probe that opens a short, ends the season, and asserts no positive NAV delta.

## F2 (High) — A margin call names a remedy that refuses to run, and no cure tool exists

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` (`enablingTool: 'settle_option'`), `#settleOptionTool` (`PRECONDITION_FAILED: short options cannot be settled before expiry`); `src/farmbench/engine/observe-alerts.ts` (`OPTION_MARGIN_CALL: 'get_options'`).
- **Observed:** `get_options` reports `marginCallCents` for an open short and points at `settle_option`, but `settle_option` rejects exactly that position before expiry. The notice points at a read-only tool. `deposit_futures_margin` exists for futures (`tools/registry/markets.ts`); there is no `deposit_option_margin`.
- **Fix:** either allow a short to be bought back/closed at the engine mark (new branch in `settleOptionPosition` with a cash check), or add a `deposit_option_margin` tool that tops up `position.marginCents`, and point the notice/`enablingTool` at it. If neither is intended, remove `marginCallCents` from the readout rather than advertise a dead end.

## F3 (High) — Margin calls post without a cash check or liquidation backstop

- **Where:** `src/farmbench/engine/market-system.ts#postOptionMarginCalls`; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`; compare `market-system.ts#enforceFuturesMaintenance` and `markets.ts#deposit_futures_margin` (registry) / `market-system.ts#depositFuturesMargin` (engine).
- **Observed:** the full shortfall is posted as `margin` debit / `cash` credit with no comparison to `finance.cashCents`, so cash can go negative. `ledger.ts#postLedgerEntry` does not guard balances. `finance/lending-night.ts#interestAccrualNight` sweeps negative cash into the operating line and `covenantsNight` increments `negativeCashDays`/`insolventDays`, so the automatic debit can cascade to `persistent_negative_cash` (`scoring.ts#bankruptcyReason`) with no agent action possible. Futures get a deadline, a cure window and forced liquidation; options get none.
- **Fix:** check available cash before posting; route the uncovered part to `accounts_payable` (as `futuresSettlementEntries` does) or force-settle the short at the engine mark after a cure window. Reuse one margin authority instead of two (F10).

## F4 (Medium) — Maintenance margin ignores moneyness, undercollateralizing deep-ITM shorts

- **Where:** `src/farmbench/engine/options.ts#optionMarginCallCents` (`underlying × quantity × maintenancePct`), `#optionMarginCents` (strike-based), `#optionIntrinsicValueCents`.
- **Probe (function-probed):** short call, strike 500, quantity 10 → at underlying 1000 maintenance required is 2000 but intrinsic liability is 5000; at underlying 600 it is 1200 vs 1000.
- **Observed:** margin never tracks the option's mark/intrinsic, so a deep-ITM short can carry far more liability than collateral; settlement then debits the difference from cash.
- **Fix:** require `max(notionalPct, |mark| + buffer)` or use a proper short-option formula, and publish the band in `calibration-bands-late.ts#LATE_CALIBRATION_BANDS`.

## F5 (Medium) — The `options-pricing-farmer` counterfactual lens does not trade an option

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` → `marketLens('options-pricing-farmer', 'market.corn price', 535, 305, ['option-exercised','option-expired'])` → `#marketLens` (corn lot + `marketTransform` + `SALE_STEPS`).
- **Observed (committed-artifact):** `docs/reference/scripted-year-baseline.json` records `seed "3"`, `metric "cash"`, `deltaCents 15950`, `pass true` for a corn spot-sale price difference. The arms are labels only; no option is opened, marked or settled.
- **Fix:** replace it with a lens whose transforms open an option and whose settlement steps settle it (or rename it `corn-price-sale-farmer` so it does not claim option coverage).

## F6 (Medium) — The `options` advice topic is a paid dead end

- **Where:** `src/farmbench/engine/market-advice.ts#ADVICE_TOPICS` includes `options`, `#adviceTopicTruth` prices it, but the only advice consumers are `#adviceSaleDecision` (price, used by `sell_spot`), `#adviceBasisLockDecision` and `#adviceHtaDecision`. `observe-views.ts#buildSalesObservationSlices` maps a topic to an enabling tool and has no `options → open_option` case (it falls back to `get_advice`).
- **Observed:** `get_advice` charges cash and owner hours for an options read that no option tool reads; the delivered signal only appears as the generic `lastPriceSignal` view.
- **Fix:** consume a fresh options signal in `openOptionTool` (bounded strike/expiry or side guidance, echoed in the result), or remove `options` from `ADVICE_TOPICS`.

## F7 (Medium) — `get_option_contracts` cannot express its handler inputs, so it always shows the flat catalog premium

- **Where:** `src/farmbench/tools/registry/quotes.ts#getOptionContracts` reads `cropId`/`crop`, `strikeCentsPerUnit`, `daysRemaining`; live `exportToolSchemas()` (schema-probed) exposes only `contract_id, days, fromDay, limit, toDay, yearIndex, zone_id, dry_run` with `additionalProperties: false`.
- **Observed:** `underlyingPriceCents` is always undefined, so `quotedPremiumCentsPerUnit` is always `optionCatalogPremiumCentsPerUnit(contract, min_strike_cents)`. The preview cannot show intrinsic or time value, and it advertises a `contract_id` the handler never reads.
- **Fix:** add `cropId`/`crop`, `strikeCentsPerUnit`, `daysRemaining` (and the standing factor) to the schema, resolve the expiry year, and drop `contract_id`.

## F8 (Medium) — `open_option`'s provider schema omits `contractId` from top-level properties

- **Where:** `src/farmbench/tools/registry.ts#withRequiredArgs` + `REQUIRED_TOOL_ARGS.open_option`.
- **Observed (schema-probed):** `additionalProperties: false`, `contractId` appears only inside the `allOf` anyOf branch, and `contract_id` is a top-level property. A strict provider validator rejects the `contractId` spelling the schema itself requires; `normalizeToolArgKeys` (`registry-types.ts`) rescues `contract_id → contractId` at dispatch.
- **Fix:** include the required-alternative keys in the top-level `properties` projection in `withRequiredArgs`, or drop `additionalProperties: false` for the generated schemas.

## F9 (Medium) — Option premium standing is processor reputation, and option trading never moves standing

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool` calls `getReputationScore(state, COUNTERPARTY.processor)`; `src/farmbench/engine/options.ts#standingPriceFactor` documents broker standing; `src/farmbench/engine/reputation.ts#COUNTERPARTY` has no broker/options key.
- **Observed:** premium depends on a counterparty unrelated to the option market, and no option workflow writes it. Buyer standing in this lens is inert (no effect on, and no effect from, option trades).
- **Fix:** add an options/broker counterparty (or use the lender/broker standing the docs describe), show the factor and source in `get_options`, and decide whether option trading should move it.

## F10 (Low) — Two margin-call authorities post the same debit

- **Where:** `market-system.ts#postOptionMarginCalls` and `financial-lifecycle.ts#advanceFinancialLifecycles` (both at 20%), running in the same Night tick (`CANONICAL_SYSTEM_ORDER`: `markets` before `finance`).
- **Observed:** netting on `marginCents` prevents a double charge today, but two writers own one authority; a rate or formula change in one would double-charge or diverge.
- **Fix:** delete one pass and have the survivor own posting; keep the other as a read-only projection.

## F11 (Low) — Published helpers with no live caller

- **Where:** `src/farmbench/engine/options.ts#optionPremiumTotalCents`; `src/farmbench/engine/market-system.ts#nightlyPositionMarks`, `#optionPositionMarks`, `#futuresPositionMarks`.
- **Observed:** `lat.md/finance.md` names `nightlyPositionMarks`, but nothing in `src/` calls it; `optionPremiumTotalCents` is defined and never imported.
- **Fix:** wire them into `get_options`/observation, or mark them as test-only API and stop documenting them as live.

## F12 (Low) — The two-argument `optionPremiumCentsPerUnit` still returns a flat catalog number

- **Where:** `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` (fallback branch) → `#optionCatalogPremiumCentsPerUnit`.
- **Observed (function-probed):** `optionPremiumCentsPerUnit(contract, 500)` = 20 regardless of the underlying; the short form looks like a quote but has no intrinsic. The live `open_option` path always passes underlying and days, so this is a fallback hazard, not the live seam.
- **Fix:** rename it `optionCatalogPremiumOnlyCentsPerUnit`, or require the engine close and days for any quote-shaped call and return a tagged object otherwise.

## F13 (Low) — Time value is computed from two different bases and includes intrinsic

- **Where:** `options.ts#quoteOptionPremiumCents` calls `#optionTimeValueCents` with `premiumCentsPerUnit: catalogFloor, quantity: 1`; `#optionMarkValueCents` calls it with the position's paid `premiumCentsPerUnit` and full `quantity`.
- **Observed (function-probed):** the mark's time value (52 for 10 units at 90/364 days) is based on the paid premium, which already includes intrinsic; quote-time time value is based only on the catalog floor. There is no stored time-value component.
- **Fix:** store `timeValueCentsPerUnit` on the position at open and decay only that, keeping intrinsic separate.

## F14 (Low) — Settlement and margin passes disagree on a missing price

- **Where:** `financial-lifecycle.ts#advanceFinancialLifecycles` uses `marketPrice(...) || strike` for both settlement and margin; `market-system.ts#postOptionMarginCalls` uses raw `marketPrice` (0 when missing); `options.ts#optionMarginCallCents` does not validate the price.
- **Observed:** a missing/zero crop price settles as at-the-money at strike in finance but suppresses the call in the market pass. A NaN would flow into a ledger amount and throw.
- **Fix:** one shared mark resolver that fails closed (or returns a published fallback) for both passes, and validate the price in `optionMarginCallCents`.

## F15 (Low) — `contract_size` is catalog data with no engine reader

- **Where:** `src/farmbench/catalog/data/options/contracts.json` (`contract_size: 5000`), `src/farmbench/catalog/schemas.ts#OptionContractSchema`.
- **Observed:** no `src/` reader outside the schema; `quantity` is treated as units, so one "quantity" is one bushel, not one 5,000-bu contract. Premium and margin math are per unit, so they are internally consistent but the published contract size is dead.
- **Fix:** either size trades in contracts (`contract_size` multiplies premium/margin/fees) or remove the field and document `quantity` as units.

---

## Non-findings (checked, no defect)

- Live `open_option` premium is intrinsic + sqrt-of-time, floored by the catalog rate, standing-adjusted, and priced from the engine close (`options.ts#quoteOptionPremiumCents`, `#openOptionPosition`).
- Time value decays with a real `sqrt(remaining/totalDays)` and is zero at expiry (`options.ts#optionTimeValueCents`).
- Nightly marks persist from the evening close (`market-system.ts#markOptionsToMarket`; `markets.ts#stepMarketPrices` returns early outside `evening`).
- Caller premium/mark/underlying/volatility/exercise values are ignored and echoed (`IGNORED_SALE_PRICE_ARGS`; `#settleOptionTool`), corroborated by `validity/engine-exploits.ts#engine_option_caller_mark`.
- `open_option`/`settle_option` are registered, phase-`*`, admitted and state-mutating through `dispatcher.ts#invokeToolCore` with balanced ledger postings and once-keyed exchange fees.
