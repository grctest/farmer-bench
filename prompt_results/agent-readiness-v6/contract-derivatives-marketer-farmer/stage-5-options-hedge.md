# Stage 5 - Options hedge

**Persona intent.** Use listed calls and puts only to hedge physical grain: pay/receive an
engine-priced premium, post short margin, mark to the engine, exercise or expire at Night, release
margin, and never let a caller underlying price or exercise flag decide the payout.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard`; horizon: 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Partially functional.** The option rail is real: catalog validation, engine-marked
premium, margin posting, one-shot settlement, Night marks and margin calls all exist and caller
marks are ignored. But the hedge constraint is not enforced anywhere (V35-02 re-derived), the
short-option maintenance margin is wrong for puts, and open option value/obligation is absent from
NAV.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Open option | `open_option`, phase `*` (night refused) | `advancedSystemsToolEntries`, order 121, domain `options`; required `contractId`, `quantity`, `strikeCentsPerUnit` | resolves catalog contract, validates side/quantity/strike, expires within listed series, ignores/echoes `underlyingPriceCents`, `volatilityPct`, `exercise`, `floorPriceCentsPerUnit` and sale-price aliases | `openOptionPosition` builds position from engine underlying close; posts premium, short margin, exchange fee | not at night | `options.positions`; `assertOptionsPosition` validates bounds and unique ids | `enablingTool: settle_option` in result errors | long: marketing debit/cash credit premium; short: cash debit/marketing credit premium + margin debit/cash credit; fee marketing/cash | `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool` line 965; `src/farmbench/engine/options.ts#openOptionPosition` line 234 | source-verified |
| Premium | engine | n/a | `optionPremiumCentsPerUnit` with engine close and days remaining → `quoteOptionPremiumCents` | none | none | stored `premiumCentsPerUnit` | result `priceSource: engine_close` | premium posted at open | `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` line 139; `#quoteOptionPremiumCents` line 66 | source-verified |
| Short margin | engine | n/a | `optionMarginCents` = strike × quantity × catalog `margin_pct` (15-18%) | margin account | n/a | stored `marginCents` | `get_options` | margin debit / cash credit | `src/farmbench/engine/options.ts#optionMarginCents` line 189 | source-verified |
| Settle option | `settle_option`, phase `*` (night refused) | order 122 | requires open position; short cannot settle before expiry; exercise derived from moneyness at engine mark; caller mark/exercise echoed | `settleOptionPosition`; posts incremental cash and margin release; exchange fee | Night auto-settlement in `advanceFinancialLifecycles` | position status changes once; `ALREADY_SETTLED` on retry | notices `OPTION_AUTO_SETTLED` at Night | settlement cash to marketing/cash; margin release cash debit/margin credit | `advanced-systems.ts#settleOptionTool` line 1262; `src/farmbench/engine/options.ts#settleOptionPosition` line 427; `#optionSettlementCashFlowCents` line 514 | source-verified |
| Exercise decision | engine | n/a | `optionInTheMoney` at the engine mark for both sides; `shouldExerciseOption` (long-only) is a separate helper | none | n/a | n/a | result `reason` | determines intrinsic exchange | `src/farmbench/engine/options.ts#shouldExerciseOption` line 416; `#optionInTheMoney` line 406 | source-verified |
| Night mark | automatic | no tool | `markOptionsToMarket` persists mark value/price/day and P&L; `optionMarkOf` computes mark and floor | persisted mark fields | markets system at Night | `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`; `assertOptionsPosition` does not validate them | `get_options` `markSource: persisted_nightly` | no cash | `src/farmbench/engine/market-system.ts#markOptionsToMarket` line 2101; `#optionMarkOf` line 1887 | source-verified |
| Margin call | automatic | no tool | `postOptionMarginCalls` charges `optionMarginCallCents` = max(0, underlying × qty × 20% − margin) and adds it to `marginCents` | margin debit / cash credit | markets system at Night | marginCents grows; no forced liquidation for options | `OPTION_MARGIN_CALL` notice | cash down, margin up | `market-system.ts#postOptionMarginCalls` line 2135; `options.ts#optionMarginCallCents` line 542; `OPTION_MAINTENANCE_MARGIN_RATE` line 372 | source-verified |
| Expiry auto-settle | automatic | no tool | settles open positions past expiry at the engine mark, releases margin, posts cash | position status; ledger | `advanceFinancialLifecycles` (finance Night) | settles once by status | notice | same flows as manual settle | `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` line 63 | source-verified |
| Hedge constraint | none | n/a | no inventory/position check in `open_option` or `settle_option` | n/a | n/a | n/a | n/a | naked short/long options fully allowed | grep: no `hedge` reference in `options.ts`; `openOptionTool` lines 977-1258 | source-verified (absence) |
| NAV treatment | n/a | n/a | scoring counts only `margin` (ledger balance) at par | n/a | n/a | n/a | `get_nav_breakdown` has no option bucket | open option mark/obligation absent | `src/farmbench/engine/scoring.ts#computeDetailedNav` lines 819, 855, 907 | source-verified |

## Trace details

1. **Exposed / reachable.** One entry each for `open_option`, `settle_option`, `get_options`; no
   prerequisite domain; catalog has four contracts (corn call/put, soybean call, wheat put) with
   strike bounds, `premium_pct` 4-5%, `margin_pct` 15-18% and a listed expiry. The handler requires
   the catalog-backed strike and contract, so caller labels cannot invent an option.
2. **Executed.** `openOptionPosition` validates quantity as a positive safe integer, clamps the
   requested expiry to the listed series, computes premium from the **engine** underlying close and
   margin from the catalog percentage, and the handler posts balanced entries with a per-side
   exchange-fee once key. `settle_option` refuses a short before expiry and a second settlement.
3. **Effective.** The Night pass marks positions and posts margin calls; the finance lifecycle
   settles at expiry. Caller `underlyingPriceCents`/`exercise` never reach the payout.
4. **Hedge constraint not enforced.** The persona is "options as a pure hedge", but neither opening
   nor settlement checks ownership of the underlying grain, a matching forward contract, or a
   position cap. Any number of naked shorts and longs is accepted. This confirms the historical open
   lead V35-02 from source: there is no hedge gate to enforce.
5. **Short-option margin is not risk-based.** `optionMarginCallCents` (and `get_options`'
   `maintenanceRequiredCents`) use `underlyingPrice × quantity × 20%` regardless of kind. For a
   short put, a falling underlying increases the liability `(strike − underlying) × quantity` but
   *reduces* required margin. Example (source-derived arithmetic): strike 600c, quantity 5,000,
   posted margin 450,000c (15% of strike); at underlying 600c the required is 600,000c, but at 400c
   it is only 400,000c - below posted margin - while intrinsic liability is 1,000,000c. No call is
   raised exactly when the put is deep in the money. For a short call the formula is directionally
   right.
6. **Catalog drift.** `OptionContractDefinition.contract_size` (5,000) is never read by
   `openOptionPosition` or the handler; quantity is per unit. This is metadata drift, not a pricing
   gap.
7. **NAV.** `computeDetailedNav` includes `margin` but no option mark, and a short option's
   obligation beyond posted margin is not a NAV liability. A losing short at the horizon end is
   therefore under-counted in both bases.

## Findings

- **CDM-05 (High):** short-put maintenance margin shrinks as the position goes ITM.
- **CDM-09 (Medium):** open derivative marks/obligations are absent from both NAV bases.
- **CDM-13 (Medium):** no physical-grain hedge constraint is enforced (confirms V35-02).
- **CDM-17 (Low):** margin can be stranded when settlement cash is exactly zero.
