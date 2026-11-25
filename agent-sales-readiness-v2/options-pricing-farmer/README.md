# Options-pricing farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales/valuation strategy** — open an option, verify the premium reflects intrinsic plus square-root time value, watch nightly marks, and answer a short-option margin call — can run a 365-day season through FarmBench's public tool surface. The persona does no agronomy or livestock work: correct option valuation and settlement are the whole edge. This is an original v2 re-derivation from current source, not a copy of the v1 audit in `agent-sales-readiness/options-pricing-farmer/`.

## Scope and method

- Grounded in `README.md` and the non-test docs, especially [[lat.md/marketing-channels]], [[lat.md/enterprise-economics#Options and negotiation]], [[lat.md/catalog-domains#Registers and realism data]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/events-markets#Contracts and futures]], [[lat.md/tool-catalog#Info, compliance, and systems]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation#Phase clock]].
- Opened every section-4 symbol in source and traced all callers across `src/` and `tests/`: `optionPremiumCentsPerUnit`, `optionTimeValueCents`, `optionMarkValueCents`, `optionMarginCallCents`, `settleOptionPosition`, `open_option`, `settle_option`, `market-system.ts`, `observe.ts#buildObservation`, and the input-schema fallbacks.
- No live model provider was invoked. The intended fixed-seed (`--seed 1`) probe could **not** run: `bun run farmbench smoke --seed 1` failed three times with `EIO reading .../cli/commands/{report,smoke}.ts`, then `Module not found .../cli.ts`, then a shell-level `Input/output error`. Profit evidence therefore rests on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`; probe unreproducibility is recorded as F-07.

## Verdict

**Partially ready.** The named suspect seam is fixed: the premium now includes intrinsic plus sqrt-time value and reaches cash, marks are persisted nightly, a 20% option-specific maintenance rate makes short margin calls reachable, NAV carries the margin asset, and caller prices are ignored. The single most important remaining gap is **orientation**: no tool exposes the option contract catalog (ids, strike bands, premium/margin percentages, expiry), so an agent must guess contract ids from outside the public tool surface before it can trade at all; catalogue expiry metadata is also inert and caller-controlled `exercise`/`positionId` remain accepted.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Positions with engine marks are observed; contract discovery and option notices still lack enabling tools. |
| 2. Premium | [stage-2-premium.md](stage-2-premium.md) | **Fixed:** intrinsic + sqrt-time quote with a catalog floor feeds the cash-opening path. |
| 3. Time value | [stage-3-time-value.md](stage-3-time-value.md) | **Fixed:** `sqrt(remaining/total)` theta reaches both open and nightly mark. |
| 4. Marking | [stage-4-marking.md](stage-4-marking.md) | **Fixed:** engine close persisted nightly as `markValueCents`/`markPriceCents`. |
| 5. Margin call | [stage-5-margin-call.md](stage-5-margin-call.md) | **Fixed:** 20% option maintenance rate makes calls reachable; two nightly paths net margin. |
| 6. Tool route | [stage-6-tool-route.md](stage-6-tool-route.md) | `open_option`/`settle_option` registered, state-mutating and cash-posting; expiry metadata inert. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Premium/mark/underlying caller values ignored and reported; `exercise` override still honoured. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Auto-settle, margin release and cash verified in source + mechanic artifact; seed 1 still unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07, resolved-since-v1 list and fix order. |

## Cross-cutting facts

- Premium chain: `quoteOptionPremiumCents` (`src/farmbench/engine/options.ts:64-106`) → `optionPremiumCentsPerUnit` (`:114-131`) → `openOptionPosition` (`:180-186`) → `open_option` handler (`src/farmbench/tools/registry/advanced-systems.ts:568-748`), which debits/credits `cash` from the ledger; caller prices are filtered by `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-102`). [[lat.md/enterprise-economics#Options and negotiation]]
- Theta and marks: `optionTimeValueCents` (`src/farmbench/engine/options.ts:250-283`) uses `Math.sqrt(remaining / totalDays)`; `optionNightMark` (`:314-334`) persists four mark fields declared at `:5-18`; `markOptionsToMarket` (`src/farmbench/engine/market-system.ts:1132-1158`) is called in the night tick at `:255`.
- Margin: `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` (`src/farmbench/engine/options.ts:303`); `postOptionMarginCalls` (`src/farmbench/engine/market-system.ts:1167-1214`, called at `:256`) and `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:54-402`, wired via `src/farmbench/engine/finance-system.ts:113`) both charge real cash and net already-posted margin.
- NAV: `margin` is now an asset bucket (`src/farmbench/engine/scoring.ts:408,436,473,494,515`) sourced from `futuresMarginAssetCents` (`src/farmbench/engine/market-system.ts:908-910`).
- Observation: `SalesMarketPositions.options` (`src/farmbench/engine/observe.ts:595-643`) and `enablingTool: 'settle_option'` (`src/farmbench/engine/observe-views.ts:452`); no `OPTION_*` entry in `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:1435`).
- Committed evidence: `docs/reference/scripted-year-baseline.json` records seed-1/2/3 profit −470,673 / +883,993 / +1,511,275 cents and `futures_options_settlement` (`profitCents: -3`, `outcome: completed`); the prose in `README.md:3` and [[lat.md/validity-evidence#Baselines]] quotes different figures, a drift recorded in F-06. [[lat.md/validity#Publication gates]]
