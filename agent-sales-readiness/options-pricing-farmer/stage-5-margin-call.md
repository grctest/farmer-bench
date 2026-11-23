# Stage 5 — Margin call

`optionMarginCallCents` is genuinely wired into the Night finance pipeline and, when it returns a positive shortfall, posts a balanced `margin`/`cash` debit that is a real cash debit. The problem is reachability: the helper is driven by the **futures** 4% maintenance rate against an option margin posted at 15–18% of strike, so a call requires the underlying to exceed roughly 3.75× the strike. With seed-1 corn at 460¢ and strikes of 400–800¢, a three-day probe produced no call at all — the persona's margin-call response is a dead branch in practice.

## What works

- The call is computed and posted by `advanceFinancialLifecycles`: for each open short it derives `mark = marketPrice(...) || strike` (`src/farmbench/engine/financial-lifecycle.ts:152-156`), calls `optionMarginCallCents({position, underlyingPriceCents: mark, maintenancePct})` (`:157-161`), and on a positive amount posts `{margin: debit, cash: credit}` (`:163-171`). It then increments `position.marginCents`, records the id, and emits an `OPTION_MARGIN_CALL` notice (`:173-190`). When any call lands, `finance.cashCents` is rewritten from the ledger (`:371-380`). [[lat.md/finance#Lifecycles and reports]]
- The nightly hook is live: `financialLifecyclesNight` (`src/farmbench/engine/finance/lifecycle-night.ts:25-34`) is called by `createFinanceSystem` at `src/farmbench/engine/finance-system.ts:99`, and `finance` is in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-36`). [[lat.md/finance-night#Lifecycle and household]]
- `settleOptionPosition` closes the position and releases the posted margin: `optionSettlementCashFlowCents` (`src/farmbench/engine/options.ts:286-304`) returns `marginReleaseCents` for a short, posted as `{cash: debit, margin: credit}` (`financial-lifecycle.ts:106-125`; same in `settle_option`, `src/farmbench/tools/registry/advanced-systems.ts:805-823`).
- The seed-1 probe confirmed the open leg posts real cash: opening a 100,000-unit short at strike 500 returned `marginCents: 7,500,000`, `premiumCents: 2,000,000`, and cash fell by 5,500,000 as expected.

## What is broken or missing for an AI agent

- **F-03 — the call is economically unreachable.** `maintenancePct = FUTURES_MAINTENANCE_MARGIN_RATE * 100` (`financial-lifecycle.ts:149`), where `FUTURES_MAINTENANCE_MARGIN_RATE = 0.04` (`src/farmbench/engine/markets.ts:49`). `optionMarginCallCents` computes `required = underlying × quantity × 4%` and subtracts posted margin (`options.ts:307-326`), while `optionMarginCents` posted `strike × quantity × margin_pct` (`:52-64`) with `margin_pct` 15% (corn/wheat) or 18% (soybean) in `src/farmbench/catalog/data/options/contracts.json`. A call needs `underlying > (margin_pct / 4%) × strike`, i.e. >3.75× or >4.5× strike. [[lat.md/events-markets#Contracts and futures]]
- **Probe observation:** seed 1, short 100,000 @ strike 500, posted margin 7,500,000¢; the engine mark was 460¢ so `required = 1,840,000¢` — a 5,660,000¢ shortfall against the threshold. Three `advance_one_day` calls moved cash only via ordinary nightly obligations; `marginCents` stayed 7,500,000 and no `OPTION_MARGIN_CALL` notice appeared.
- **There is no agent-side "answer the call" tool.** The debit happens automatically at Night, and no `pay_margin` / `meet_margin_call` route exists; the only mutations available are `settle_option` (which realizes the whole position) or doing nothing. `noticeEnablingTool` (`src/farmbench/engine/observe.ts:2165-2176`) has no `OPTION_MARGIN_CALL` case, so the notice carries no enabling tool even when it does fire.
- **The margin asset is invisible to NAV.** While a short is open, cash is down by the margin but the offsetting `margin` account (`src/farmbench/engine/ledger.ts:57`) is not a NAV bucket (`src/farmbench/engine/scoring.ts:267-284`), so reports understate NAV by the posted margin until release. [[lat.md/scoring#NAV and outcomes]]

## How to fix

- Introduce an option-specific `OPTION_MAINTENANCE_MARGIN_RATE` (e.g. 10–12% of notional) in `options.ts`, validate it in the catalog/provisional register, and pass it from `financial-lifecycle.ts:149` instead of the futures 4% rate; add a seeded test that a short call whose underlying rises 20% triggers a cash debit and an `OPTION_MARGIN_CALL` notice.
- Add an explicit `respond_margin_call` tool (or make `settle_option` accept a `meet_margin:true` intent) so the agent can choose to post cash, reduce, or close, and map `OPTION_MARGIN_CALL` to that tool in `noticeEnablingTool`.
- Add the `margin` account balance to `collectRawSums`/`assembleNav` (`scoring.ts:205-238,247-305`) so a restricted-margin asset is valued while the position is open.

## Evidence

Seed-1 probe: short open margin 7,500,000¢, cash −5,500,000¢, three Night advances with no margin notice or margin change. Source-verified: `options.ts:52-64,307-326`; `financial-lifecycle.ts:149-196,371-380`; `markets.ts:49`; `finance/lifecycle-night.ts:25-34`; `finance-system.ts:99`; `advanced-systems-state.ts:128-145`; `catalog/data/options/contracts.json`; `scoring.ts:267-284`. Probe ran successfully (folder README, F-11).
