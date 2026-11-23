# Findings and fixes — options-pricing farmer

Severity-ranked findings from a source-verified audit of the option premium / mark / margin-call operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, schema fallbacks, the Night finance pipeline, ledger postings and the NAV fold were checked separately. A fixed-seed (`--seed 1`) `createRun` → `createSession` → `invokeTool` probe **ran successfully** with `/workspace/.tools/bun` (no EIO), so observed probe values are recorded verbatim rather than invented; no live model provider was used. Profit evidence rests on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Premium is a flat catalog `strike × premium_pct`, with no intrinsic/underlying link; probe pays 20¢/unit at a 460¢ market with 0 intrinsic. | 2, 3, 8 |
| F-02 | **High** | No nightly mark-to-market: `optionMarkValueCents` is read-only via `get_options`, no persisted mark field, closed positions still show a mark. | 4 |
| F-03 | **High** | Short-option margin call wired but unreachable: futures 4% maintenance vs 15–18% posted margin needs >3.75× strike; seed-1 probe produced no call. | 5 |
| F-04 | Medium-High | No tool exposes the option contract catalog (ids, strike bands, premium/margin %, expiry) and no option opportunity/alert in observation. | 1 |
| F-05 | Medium-High | `expiry_month` and `contract_size` unused; default expiry is day 20 of the opening year, so an unqualified open fails after day 20. | 1, 6 |
| F-06 | Medium | `margin` asset is excluded from NAV buckets, so posted short margin temporarily understates NAV. | 5, 8 |
| F-07 | Medium | Time value has only a read-only caller and `structuredMarketingPayoffCents` has no production caller; theta is never realized. | 3 |
| F-08 | Medium | Caller-controlled `exercise` override and unguarded caller `positionId`; strike choice silently swings the flat premium 2×. | 7 |
| F-09 | **Critical** | No option driver/scenario; fixed-seed baseline never opens an option and loses ~$56k on seed 1; no profitability floor. | 8 |
| F-10 | Info (works) | `open_option`/`settle_option` are exposed and state-mutating, ledger/cash postings balance, caller mark is ignored, nightly auto-settle is wired into finance Night. | 6, 7, 8 |
| F-11 | Info (probe) | Documented EIO did not block the probe: seed-1 dispatcher probe succeeded and is recorded verbatim; mount flakiness remains a caveat for other files. | all |

---

## F-01 — Critical — premium is a flat catalog percentage, not intrinsic plus time value

- **Evidence:** `optionPremiumCentsPerUnit` (`src/farmbench/engine/options.ts:28-37`) returns `Math.max(1, Math.round(strikeCentsPerUnit * contract.premium_pct / 100))`; it never calls `optionIntrinsicValueCents` (`:117-134`) or `optionTimeValueCents` (`:137-170`). `openOptionPosition` (`:67-114`) and `open_option`'s `optionPremiumTotalCents` (`src/farmbench/tools/registry/advanced-systems.ts:629-633`) are the live chain into cash (`:644-717`). Seed-1 probe: `open_option` long 1,000 @ strike 500 on `opt-corn-call-dec` returned `premiumCentsPerUnit: 20`, `premiumCents: 20000` while `get_market_prices` corn was 460 and `get_options` showed `intrinsicValueCents: 0`, `markValueCents: 4000`. [[lat.md/enterprise-economics#Options and negotiation]] claims option value splits into intrinsic and time value; the paid premium does not. The schedule is tagged provisional ("an internal options model, not an exchange quote") at `src/farmbench/catalog/provisional.ts:386-393` and `src/farmbench/catalog/source-register.ts:577-589`.
- **Effect:** the persona's entire valuation edge is inverted — it pays 20¢/unit for a claim the engine marks at 4¢/unit, and no movement in the underlying can change the premium paid. The flat premium does reach cash, but it is not an option price responding to intrinsic or theta.
- **Fix:** add `quoteOptionPremiumCents(contract, strike, underlyingPriceCents, daysRemaining, volatilityPct)` returning clamped `intrinsic + time value`, call it from both `openOptionPosition` and the `open_option` cash path, and make `get_options`/settlement use the same quote. Update [[lat.md/enterprise-economics#Options and negotiation]] and the provisional register; add a seed-1 regression asserting premium rises with the underlying and falls nearer expiry.

## F-02 — High — marks are computed on demand, never persisted or marked nightly

- **Evidence:** `optionMarkValueCents` (`src/farmbench/engine/options.ts:173-183`) has exactly one production caller, `get_options` (`src/farmbench/tools/registry/advanced-systems.ts:136-154`); it is absent from `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:53-395`), whose margin branch uses its own `marketPrice` (`:154-156`). `OptionsPositionState` (`src/farmbench/engine/state/advanced-systems-state.ts:128-145`) has no mark field, and no tick system writes one. Probe: after `settle_option` the position was `status:'exercised'` yet `get_options` still returned `markValueCents: 4000`. [[lat.md/tools#Observations]]
- **Effect:** "watch marks each night" is not supported by state — the value is recomputed at read time, can appear on closed positions, and never drives cash, margin or NAV. An agent cannot audit marks from a persisted record.
- **Fix:** add `markValueCents`/`markPriceCents`/`markDay` to `OptionsPositionState`, write them for open positions in a Night step beside `advanceFinancialLifecycles`, have `get_options` return persisted marks (zero/omit for closed positions), and make the margin branch reuse the same helper.

## F-03 — High — margin-call cash debit is wired but economically unreachable

- **Evidence:** `optionMarginCallCents` (`src/farmbench/engine/options.ts:307-326`) computes `required = underlying × qty × maintenancePct` minus posted margin; `financial-lifecycle.ts:149` supplies `FUTURES_MAINTENANCE_MARGIN_RATE * 100` with the rate 0.04 (`src/farmbench/engine/markets.ts:49`), while posted margin is `strike × qty × margin_pct` with 15–18% in `src/farmbench/catalog/data/options/contracts.json` (`options.ts:52-64`). A call needs underlying >3.75× (corn) or >4.5× (soybean) strike. Probe: short 100,000 @ strike 500 posted 7,500,000¢ margin; engine mark 460 gives required 1,840,000¢, and three `advance_one_day` calls produced no `OPTION_MARGIN_CALL` notice and unchanged margin. The posting itself is real (`financial-lifecycle.ts:163-190`) and wired via `finance-system.ts:99`. [[lat.md/events-markets#Contracts and futures]]
- **Effect:** a short-position margin call never fires in a normal seed-1 year, so the persona cannot practice its defining response; the only observable margin event is the one-time posting at open.
- **Fix:** introduce an option-specific maintenance rate validated through the catalog/provisional register and pass it at `financial-lifecycle.ts:149`; add a seeded test where a 20% price rise triggers a cash debit plus notice; add an explicit respond-to-call tool and map `OPTION_MARGIN_CALL` to it in `noticeEnablingTool` (`src/farmbench/engine/observe.ts:2165-2176`).

## F-04 — Medium-High — no contract discovery tool and no option opportunity in observation

- **Evidence:** the only read of `context.catalog.options.contracts` in `src/` is `advanced-systems.ts:589` inside `open_option`; it validates a caller id and is never returned. `get_options` (`:124-170`) shows only existing positions; the seed-1 empty book returned `positions: []`. `buildObservation` (`src/farmbench/engine/observe.ts:669-1226`) has no `option` reference, `visibleProfitOpportunities` (`:32`) has no option source, and `noticeEnablingTool` (`:2165-2176`) has no `OPTION_*` case. [[lat.md/tool-catalog#Info, compliance, and systems]] [[lat.md/tools#Observations]]
- **Effect:** the agent cannot learn legal contract ids, strike bands or expiry before trading; on an empty book it must guess strings from outside the tool surface, which is not agentic orientation.
- **Fix:** add a `get_option_contracts` tool returning validated contract fields, add an option opportunity with `enablingTool`, and attach enabling tools to option notices.

## F-05 — Medium-High — catalog expiry and contract size are inert; default expiry rejected after day 20

- **Evidence:** `expiry_month` exists only in `src/farmbench/catalog/schemas.ts:948`; `contract_size` has no engine usage. `openOptionPosition` defaults expiry to `expiresYearIndex ?? openedYearIndex` and `expiresDay ?? contract.expiry_day` (20) then throws when expiry precedes opening (`src/farmbench/engine/options.ts:75-90`). Contracts in `src/farmbench/catalog/data/options/contracts.json` name December/November/July but set `expiry_day: 20`.
- **Effect:** a "December" call opened after day 20 with no explicit expiry arguments fails `VALIDATION_ERROR`, and even a manually supplied expiry has no link to the named month; `quantity` rather than `contract_size` silently defines exposure.
- **Fix:** resolve the default expiry from `expiry_month`/`expiry_day` to the first occurrence after opening within the horizon, echo resolved expiry and sizing in `open_option` data, and either apply `contract_size` or remove it from the schema.

## F-06 — Medium — NAV excludes the posted margin asset

- **Evidence:** `CHART_OF_ACCOUNTS` marks `margin` as an asset (`src/farmbench/engine/ledger.ts:57`), but `collectRawSums` (`src/farmbench/engine/scoring.ts:205-238`) and `assembleNav` (`:247-305`) include only cash, inventory, machinery, structures, livestock, apiary, growing, perennial, land, receivables, prepaid, coop equity, automation, sensors and water rights. `computeNav` (`:322-327`) inherits the omission. Probe: a short open moved cash −5,500,000¢ (premium +2,000,000, margin −7,500,000) with no NAV bucket for the 7,500,000¢ margin asset. [[lat.md/scoring#NAV and outcomes]]
- **Effect:** while a short is open, reported NAV is depressed by the restricted margin; the final release returns the cash, so the distortion is a measurement/timing error rather than a permanent loss, but it corrupts mid-season NAV and any margin-call counterfactual.
- **Fix:** add a `margin` bucket to the raw sums, haircut table and `NavBreakdown` with a published factor, and assert NAV parity for a short before/after a margin call.

## F-07 — Medium — theta is never realized; structured-marketing payoff helper is dead

- **Evidence:** `optionTimeValueCents` (`src/farmbench/engine/options.ts:137-170`) is called only by `optionMarkValueCents:181`; `settleOptionPosition` (`:207-257`) settles on intrinsic plus premium and `optionMarginCallCents` (`:307-326`) on price × qty × rate. `structuredMarketingPayoffCents` (`:329-341`) has no production caller — only `tests/unit/engine/negotiation-options-marketing.test.ts:307-315`. [[lat.md/enterprise-economics#Options and negotiation]]
- **Effect:** the sqrt-of-time decay the persona watches cannot contribute to realized cash; a documented valuation helper is inert.
- **Fix:** route time value through the shared premium quote used at open and settlement, and either wire `structuredMarketingPayoffCents` to a structured-marketing route or delete it.

## F-08 — Medium — caller-controlled exercise and position id

- **Evidence:** `settle_option` honours a boolean `input['exercise']` verbatim (`src/farmbench/tools/registry/advanced-systems.ts:753-756`) instead of `shouldExerciseOption` (`src/farmbench/engine/options.ts:196-204`), and `open_option` accepts a caller `positionId` and appends without a duplicate check (`:602-604,710-714`). The fallback schemas expose both `exercise` and `positionId` (`src/farmbench/tools/input-schema-fallbacks.json#tools.settle_option`). Strike choice within the 400–800¢ band moves the flat premium 16→32¢/unit. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent can force early realization against its own interest or create ambiguous ids that make `.find()` settle the wrong position; strike-driven premium changes are unledgered as valuation decisions.
- **Fix:** derive exercise from the engine mark, disclose any forced-close override, reject duplicate ids, and add a probe asserting caller premium/strike-only attempts cannot alter the engine-derived quote beyond the documented band.

## F-09 — Critical — no option season and no profitability evidence

- **Evidence:** grep for `'open_option'`/`'settle_option'` outside tools/tests finds only the exploit probe (`src/farmbench/validity/engine-exploits.ts:94,109`); no driver or scenario opens an option. `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`; [[lat.md/validity-evidence#Baselines]] and root `README.md:3-7` call it reproducibility evidence with no profitability floor. [[lat.md/validity#Calibration and performance]]
- **Effect:** there is no committed artifact showing premium, mark or margin call landing in cash, receivables or NAV across a 365-day season, and an options strategy cannot be scored against a control.
- **Fix:** add an `options_pricing` lifecycle driver that opens near-the-money, advances to a Night close, asserts the mark and settles; publish its cash/NAV/margin deltas in the baseline and enforce a published profitability floor once pricing is fixed.

## F-10 — Info (verified working, no fix required)

- `get_options` / `open_option` / `settle_option` are registered via `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:1710-1729`) and spread into `TOOLS` (`src/farmbench/tools/registry.ts:180-182`); all are `phase:'*'` with fallback argument keys.
- `open_option` and `settle_option` mutate real state with balanced ledger postings and `finance.cashCents` write-back (`advanced-systems.ts:644-718,764-840`); `postLedgerEntry` rejects unbalanced entries (`src/farmbench/engine/ledger.ts:133-149`).
- Caller-supplied mark is ignored and reported in `ignoredArgs` (`advanced-systems.ts:748-752,849-851`), with committed exploit evidence (`src/farmbench/validity/engine-exploits.ts:92-123`).
- Nightly auto-settlement and margin posting are live through `financialLifecyclesNight` (`src/farmbench/engine/finance/lifecycle-night.ts:25-34`) called by `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:99`), in canonical order after `markets` (`src/farmbench/engine/tick.ts:18-36`). [[lat.md/simulation#Tick ordering]]
- Settlement notices are published through `buildObservation`'s 100-notice slice (`src/farmbench/engine/observe.ts:42,1006-1020`).

## F-11 — Info (runtime probe availability)

- **Evidence:** the brief anticipated `EIO reading .../src/farmbench/core/rng.ts` on the shared mount, but a fixed-seed probe with `/workspace/.tools/bun` completed: `createRun({seed:'1'})` → `createSession` → `invokeTool('get_options')` returned `PROBE_OK "OK" {"positions":[],"openPositions":0}`; the full open/mark/settle sequence and the short-open/Night-advance sequence also returned `EXIT=0`. An earlier variant using the wrong import path failed with a module-resolution error (not EIO) and was corrected. Other `src/**` reads remained intermittently flaky, which is why every source claim here is re-verified by direct file reads.
- **Effect:** runtime observations in this audit are real probe results, not fabrications; however a single successful probe is not a full 365-day replay, so F-09 still stands.
- **Fix:** none required; record the seed-1 probe commands and outputs as a committed replay artifact once an option driver exists (F-09).

## Recommended fix order

1. **F-01** — make premium a state-derived intrinsic-plus-sqrt-time quote used by open, mark and settlement (the persona's edge cannot work without this).
2. **F-03, F-02** — make margin calls reachable with an option-specific maintenance rate and persist nightly marks so risk is observable and real.
3. **F-04, F-05** — expose contract discovery and fix expiry/sizing defaults, so an agent can actually open a valid position through tools.
4. **F-06, F-07** — value the margin asset in NAV and make time value/structured payoff live so observed value matches realized value.
5. **F-08** — close the remaining caller-control seams (forced exercise, duplicate ids).
6. **F-09** — add a seeded option driver, publish its cash/NAV evidence, and enforce a profitability floor; re-run the seed-1 probe (F-11) against it.
