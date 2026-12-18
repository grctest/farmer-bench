# Findings and fixes — option position

Re-derived from current `src/` on 2026-12-18. No tests, no probe, no source edits. Severity rubric from the prompt: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

Counts: Critical 0 · High 0 · Medium 2 · Low 4. All findings are **source-verified**.

## OPT-A — Medium — option premium is priced from the processor's standing, not an options counterparty

- Where: `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool.invoke` line 1106 `getReputationScore(state, COUNTERPARTY.processor)` → `src/farmbench/engine/options.ts#quoteOptionPremiumCents` line 115 `standingPriceFactor(input.standingScore)`; `COUNTERPARTY` in `src/farmbench/engine/reputation.ts#COUNTERPARTY` has no options/broker/exchange key. The same processor score is reused by `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` line 1237.
- Why: the instrument's premium moves up to ±10% with a meat processor's reputation (`recordProcessorStanding`, livestock sales/defaults), while opening/settling options never moves that score. An agent cannot build or repair option standing through option activity, and the advertised "standing reaches market terms" (`lat.md/finance.md#Final finance parity pass`) is attributed to an unrelated counterparty. It is a live, persisted score — not a caller label — so this is a partial mechanic / material agent friction, not a caller-forgery defect.
- Fix: add `optionsBroker` (or `exchange`) to `COUNTERPARTY` in `reputation.ts`, seed it via `Object.values(COUNTERPARTY)` in `createReputationState`, resolve it in `getOptionsContracts`/`get_options`, and replace both `COUNTERPARTY.processor` reads in `advanced-systems.ts#open_option` and `market-system.ts#futuresMaintenanceFloorCents` with the new key; keep `processor` for processor-only channels. Publish the score source in `get_options` (`standingSource`) and document the seam in `lat.md/finance.md`.
- Positive regression: identical contract/strike/close/days with broker score 85 quotes a strictly lower per-unit premium than broker score 50; score 50 stays exactly the catalog-floor×time-value quote (`standingPriceFactor(50) === 1`).
- Negative regression: changing only the processor score (via `recordProcessorStanding`) leaves the option premium unchanged; a caller-supplied `standingScore` key is still ignored/echoed.

## OPT-B — Medium — options opened after their listed expiry roll into the next crop year, outside the 365-day horizon

- Where: `src/farmbench/engine/options.ts#optionContractExpirySeries` lines 215–227 rolls `expiresYearIndex` to `yearIndex + 1` when `expiresDay < day`; `open_option` (`advanced-systems.ts` lines 1046–1094) calls it unconditionally; catalog expiries (`catalog/data/options/contracts.json`) are corn Dec 20 (run day 265), soybean Oct 20 (day 234), wheat Jun 20 (day 112) on a March–February crop-year calendar (`src/farmbench/core/calendar.ts#CROP_YEAR_MONTHS`).
- Why: an opening after the listed expiry day sends `expiresYearIndex` to 1. Within a 365-day run (year 0 only) `advanceFinancialLifecycles` (`financial-lifecycle.ts` line 84) never sees `optionExpired`, and the short-side precondition in `settle_option` (`advanced-systems.ts` lines 1291–1305) forbids an early manual close. Premium and short margin stay booked, the position is still `open` at terminal, and `get_upcoming_obligations` (`tools/registry/finance.ts` line 283) hides the deadline because it filters `expiresYearIndex === state.clock.yearIndex`. This is a source-derived horizon impossibility, not a runtime claim; observation still lists the deadline via `namedDeadlines` (`observe-alerts.ts` lines 673–682), so the state is not truly hidden from the agent.
- Fix: in `open_option`, refuse an opening whose `state.clock.day > runDayFromCalendarDate(contract.expiry_month, contract.expiry_day)` with a specific `VALIDATION_ERROR` (`reason: 'listed expiry already passed this crop year'`, `allowedSeries: [series]`, `enablingTool: 'open_option'`) before any cash move; and drop the `expiresYearIndex === state.clock.yearIndex` filter in `finance.ts#upcomingObligations` so a rolled position's deadline is disclosed with its year.
- Positive regression: an opening on day 234 for the soybean contract is accepted and auto-settles at expiry day 234 of the same year; a rolled position's deadline appears in `get_upcoming_obligations` with its year.
- Negative regression: an opening on day 300 for the corn contract posts no premium/fee/position and returns the specific validation code; a second Night pass on an open short never double-posts margin.

## OPT-C — Low — published option `contract_size` is never enforced or read

- Where: `src/farmbench/catalog/data/options/contracts.json` publishes `contract_size: 5000` for all four contracts and `catalog/schemas.ts#OptionContractDefinition` requires it; `open_option` reads only a positive integer `quantity` (`advanced-systems.ts` line 991) and `options.ts#requirePositiveQuantity` (lines 593–599). Repository-wide, `contract_size` appears only in the schema and catalog data.
- Why: the instrument is advertised as exchange-traded with a 5,000-bu contract, but an agent can open 1 bu or 5,001 bu with the same per-unit premium and margin. Localized catalog/engine drift rather than a broken settlement path.
- Fix: in `open_option`, require `quantity % contract.contract_size === 0` (return `VALIDATION_ERROR` with `contractSize` and `reason`), or stop publishing `contract_size` as a term and document `quantity` as a free lot size in `lat.md/enterprise-economics.md#Options and negotiation` and `get_option_contracts`.
- Positive regression: `quantity = 5000` opens and prices exactly as today; `get_option_contracts` echoes `contractSizeCents`/`contractSizeUnits` from the catalog row.
- Negative regression: `quantity = 5001` is refused before any cash move; a caller-supplied `contractSize` key is echoed in `ignoredArgs`.

## OPT-D — Low — margin calls have no option-specific cure tool and their notice points at a read tool

- Where: `src/farmbench/engine/market-system.ts#postOptionMarginCalls` (lines 2135–2194) and `financial-lifecycle.ts#advanceFinancialLifecycles` (lines 168–206) debit `margin`/credit `cash` directly; the notice carries only a message and no `enablingTool`; `src/farmbench/engine/observe-alerts.ts` line 4476 maps `OPTION_MARGIN_CALL` to `get_options` (a read tool). Futures have `deposit_futures_margin` / `FUTURES_MARGIN_ENABLING_TOOL` (`market-system.ts` lines 1242–1248); there is no equivalent for options.
- Why: a cash-poor farm is pushed negative and swept by the operating line with no actionable top-up path named to the agent. The charge is posted once and netted through `optionMarginCallCents`, so it is not destructive, but the recovery route is material friction.
- Fix: register `deposit_option_margin` in the `options` domain (mirroring `depositFuturesMargin`, with a published cure-day count), or at minimum add `enablingTool: 'borrow_operating_line'` to the `OPTION_MARGIN_CALL` notice/message and expose `marginCallCents`/`cureByDay` in `get_options` (already exposes `marginCallCents`, so add the deadline and tool).
- Positive regression: a shortfall is posted once, the notice names an executable cure tool, and a top-up restores the maintenance floor without further cash movement.
- Negative regression: a second Night pass on the same position posts no further call (`optionMarginCallCents` nets posted `marginCents`), and a long position never receives a call.

## OPT-E — Low — `open_option` reads `expiresYearIndex`/`expiresDay` that its provider schema does not declare

- Where: `advanced-systems.ts#openOptionTool` reads `input['expiresYearIndex']`/`input['expiresDay']` (lines 1064–1071, 1131–1142) but builds its schema with `schemaWithExtraArgs('open_option', 'options', { floorPriceCentsPerUnit })` (line 974); `schemaWithExtraArgs` (`tools/registry/schema-extras.ts`) unions only `fallbackArgKeysFor(name)` + extras, and neither `TOOL_ARG_KEYS_BY_NAME` nor `COMMON_TOOL_ARG_KEYS` in `tools/input-schema-fallbacks.ts` contains those keys (repository grep finds no `expiresYearIndex`/`expiresDay` there). The schema is `additionalProperties: false`.
- Why: the documented "caller may shorten the term" input and its out-of-series rejection/echo branch cannot be reached through the provider tool surface; dispatch validation refuses the unknown key as `VALIDATION_ERROR` before the handler runs. The handler's explicit `allowedSeries` feedback is therefore dead code from the agent's viewpoint.
- Fix: add `expiresYearIndex`, `expiresDay`, `expires_year_index` and `expires_day` to `CROSS_CUTTING_HANDLER_ARG_KEYS.open_option` in `tools/input-schema-fallbacks.ts` (and to `TOOL_ARG_ALIASES` where appropriate), or delete the unreachable handler branches and document caller expiry as unsupported.
- Positive regression: a provider call with a listed shortened expiry is admitted, accepted, and the resulting position expires on that day; the premium reflects the shorter term.
- Negative regression: an out-of-series expiry returns `VALIDATION_ERROR` with `allowedSeries` and `suppliedSeries` and posts no position.

## OPT-F — Low — `get_option_contracts` quote omits the standing factor, so it can disagree with the price actually paid

- Where: `src/farmbench/tools/registry/quotes.ts#getOptionContracts` lines 240–247 calls `quoteOptionPremiumCents` with only `contract`, `strike`, `underlyingPriceCents` and `daysRemaining` (default 30), so `standingPriceFactor` uses `undefined` → 1.0; `open_option` (advanced-systems.ts line 1106/1120) passes the persisted processor score. Neither row publishes `standingScore`, `standingFactor` or a price source.
- Why: an agent pricing a position from the read tool sees a different `quotedPremiumCentsPerUnit` from the premium charged when standing is not exactly 50 — a bounded but materially misleading observation drift.
- Fix: pass `standingScore: getReputationScore(state, <options counterparty key from OPT-A>)` into the `quoteOptionPremiumCents` call in `getOptionContracts`, and add `standingScore`, `standingFactor` and `priceSource: 'engine_close'` to the published row; use the resolved listed expiry for `daysRemaining` rather than a bare 30 when a position/crop is named.
- Positive regression: score 25 yields a strictly higher quoted premium than score 75 for the same contract/strike/close/day, equal to `open_option`'s `premiumCentsPerUnit`.
- Negative regression: neutral score 50 leaves the published quote byte-identical to the catalog-floor×time-value quote, and a caller-supplied `standingScore` is ignored/echoed.

## Resolved since prior audit

Cross-checked against current source; **not** re-reported as open defects:

- **OP-01** — caller expiry outside the listed series is rejected (`advanced-systems.ts` lines 1072–1094), and capped caller dates plus `floorPriceCentsPerUnit`, `volatilityPct` and `exercise` are echoed in `ignoredArgs` (lines 1098–1105, 1131–1142). Still true in current source.
- **OP-02** — stored premium includes the standing factor and agrees with the ledger at any standing: `openOptionPosition` passes `standingScore` into `optionPremiumCentsPerUnit` (`options.ts` lines 265–272) and `open_option` posts `position.premiumCentsPerUnit × quantity` (`advanced-systems.ts` lines 1148–1202). Still true; do not re-report.
- **OP-03** — fractional quantity no longer maps to a harness error: `numberArg` returns the finite value, `requirePositiveQuantity` throws `RangeError`, and `open_option` wraps `openOptionPosition` in `try/catch` returning `VALIDATION_ERROR` with unchanged `state` (lines 1108–1128). Resolved in current source.
- **OP-04** — `floorPriceCentsPerUnit` is dead on a plain call/put, intentionally echoed in `ignoredArgs` and recorded with disposition `echoed` in `tools/input-schema-fallbacks.ts` lines 629–635; the catalog floor is published by `get_option_contracts`. Documented limitation, not re-reported as a defect.
- **OP-05** — entity economics remain unevidenced: no authorized fixed-seed run was performed in this audit, so no profitability claim is made (see stage 9).
- **Prior audit OPT-A/OPT-B** — still present and re-derived above; retained as OPT-A and OPT-D respectively with current symbols and fixes.

## Known limitations (not re-reported as defects)

- No dedicated option NAV asset bucket: `scoring.ts` prices the `margin` ledger bucket through `futuresMarginAssetCents` (which returns the whole `margin` account balance, including short-option margin), while an open long's unrealized mark is not added to NAV. Premium is expensed at open and reversed at settlement, so terminal NAV follows realized cash; `get_options` discloses the live/persisted mark.
- `get_options` reports `markSource: 'persisted_nightly'` for settled positions because mark fields are retained on the settlement copy while `markValueCents` is zeroed — cosmetic, not a settlement error.
