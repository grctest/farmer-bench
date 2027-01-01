# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus a fixed-seed (`seed: '1'`) runtime dispatcher probe. No model provider was invoked.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | File/symbol presence, callers and formulas read directly from the current tree | Every stage and finding |
| `runtime-dispatcher-probed` | Results produced by `createRun({ seed: '1' })` + `createSession` + `invokeTool` with the public tool surface | Stages 1-8, F-01/F-02/F-04/F-05 |
| `helper-probed` | Direct seed-independent/exact-argument probes of the pure option helpers | F-02 (deep ITM), F-03 (short put direction) |

## Design docs read

Root `README.md`; all non-test `lat.md/*.md` docs were read. Most relevant:

- `lat.md/enterprise-economics.md#Options and negotiation` (the actual options design; `marketing-channels.md` only names options as an advice-signal subject)
- `lat.md/catalog-domains.md#Water, sensors, and contracts` and `lat.md/catalog.md` (option catalog/provenance)
- `lat.md/finance.md#Ledger` / `#Night settlement` / `#Final finance parity pass`
- `lat.md/finance-night.md#Lifecycle and structure wear` (`financialLifecyclesNight`)
- `lat.md/events-markets.md#Contracts and futures` (exchange fee; no short-option margin interest)
- `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md#Ignored argument policy`
- `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/scoring.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/simulation.md`, `lat.md/architecture.md`

## Source trace (caller chain)

| Helper / seam | Live caller chain |
|---|---|
| `engine/options.ts#optionPremiumCentsPerUnit` | `advanced-systems.ts#open_option` → `engine/options.ts#openOptionPosition` → `optionPremiumCentsPerUnit` → `quoteOptionPremiumCents` |
| `engine/options.ts#quoteOptionPremiumCents` | `open_option` via `openOptionPosition`; `quotes.ts#get_option_contracts` (unreachable at runtime, F-01) |
| `engine/options.ts#optionTimeValueCents` | `quoteOptionPremiumCents`; `optionMarkValueCents`; `observe-views.ts` option projection |
| `engine/options.ts#optionMarkValueCents` | `market-system.ts#optionMarkOf` → `markOptionsToMarket` / `optionPositionMarks`; `get_options`; `openPositionMarkToMarketCents` |
| `engine/options.ts#optionMarginCallCents` | `market-system.ts#postOptionMarginCalls` (called at Night by `createMarketSystem`); `financial-lifecycle.ts#advanceFinancialLifecycles`; `get_options` display |
| `engine/options.ts#optionMarginCents` | `openOptionPosition` → `open_option` |
| `engine/options.ts#settleOptionPosition` | `advanced-systems.ts#settle_option`; `financial-lifecycle.ts#advanceFinancialLifecycles` (expiry auto-settle) |
| `engine/options.ts#optionSettlementCashFlowCents` | both `settle_option` and `advanceFinancialLifecycles` |
| `engine/market-system.ts#markOptionsToMarket` | `createMarketSystem` Night pass (line 578) |
| `engine/market-system.ts#postOptionMarginCalls` | `createMarketSystem` Night pass (line 579) |
| `engine/market-system.ts#openPositionMarkToMarketCents` | `scoring.ts#computeNav` optional `margin` bucket (lines 920-925) |
| `engine/observe.ts#buildObservation` | `get_observation` dispatcher tool; sales slice budget via `observe-views-slices.ts#boundSalesSlices` |

Every helper named in the prompt docs has at least one live caller in `src/farmbench` (identifier search recorded in the transcript of this audit); zero-caller anchors: **0**.

## Seed-1 dispatcher probe

Run with:

```sh
cd /workspace/farmer-bench
bun /tmp/probe-options-final.ts   # same source embedded below; output captured
```

Common setup: `createRun({ seed: '1' })`, `createSession(run)`, public `invokeTool` for all agent actions, and `endPhase` for the clock using the same `markets`, `finance`, `climate`, `events` system instances. This keeps option marks/margin/settlement on the exact live authorities while avoiding the unrelated raster kernel cost.

### Selected raw evidence (verbatim labels and values)

```text
OPENING {"seed":"1","clock":{"yearIndex":0,"day":1,"phase":"morning","ticks":0},"cashCents":10000000,"navCents":22137700,"cornSpotCents":460,"optionTools":["get_option_contracts","get_options","open_option","settle_option"],"cornDecExpiryRunDay":265}

CONTRACTS_NO_ARGS {"id":"opt-corn-call-dec","strike":400,"catalogFloor":16,"quoted":16,"expiry":[11,20]}
... opt-corn-put-dec 400/16/16; opt-soybean-call-nov 900/45/45; opt-wheat-put-jul 450/18/18

CONTRACTS_ARG_TRY {"args":{"cropId":"corn"},"code":"VALIDATION_ERROR","issues":[{"path":"","message":"must NOT have additional properties"}],"rows":0}
CONTRACTS_ARG_TRY {"args":{"crop":"corn"},"code":"VALIDATION_ERROR",...}
CONTRACTS_ARG_TRY {"args":{"crop_id":"corn"},"code":"VALIDATION_ERROR",...}
CONTRACTS_ARG_TRY {"args":{"contract_id":"opt-corn-call-dec"},"code":"OK","rows":4}
CONTRACTS_ARG_TRY {"args":{"days":30},"code":"OK","rows":4}
OBSERVATION_ORIENTATION {"code":"OK","hasOptionContracts":4}

OPEN_LONG {"code":"OK","stateHashChanged":true,"position":{"id":"OPT-0-1-1","side":"long","qty":100,"strike":400,"premiumCentsPerUnit":63,...},"premiumCents":6300,"feeCents":5,"daysRemaining":264,"listedSeries":{"expiresYearIndex":0,"expiresDay":265},"underlyingPriceCents":460,"ignoredArgs":["underlyingPriceCents"],"spotCents":460,"intrinsicPerUnit":60,"perUnitMarkAtOpen":72.6,"markVsPremiumCents":960,"navDeltaFromOpenCents":955}

OPEN_SHORT {"code":"OK","position":{"id":"OPT-0-1-2","side":"short","qty":100,"strike":400,"premiumCentsPerUnit":63,"marginCents":6000,...},"premiumCents":6300,"marginCents":6000,"feeCents":5,"ignoredArgs":["underlyingPriceCents","volatilityPct","exercise"],"cashCents":9993990,"marginLedgerCents":6000}
SHORT_EARLY_SETTLE {"code":"PRECONDITION_FAILED","data":{"positionId":"OPT-0-1-2","expiresYearIndex":0,"expiresDay":265,"reason":"short options cannot be settled before expiry"}}

DAY_2_AFTER_NIGHT {"clock":{"day":2,"phase":"afternoon"},"cashCents":9935157,"marginLedgerCents":9240,"navCents":22137931,"cornSpotCents":462,"positions":[{"id":"OPT-0-1-1","markValueCents":7460,"markPriceCents":462,"markDay":1},{"id":"OPT-0-1-2","margin":9240,"markValueCents":-7460,"markPriceCents":462,"markDay":1}],"optionNoticeCount":1,"optionNotices":[{"code":"OPTION_MARGIN_CALL","day":1,"message":"Short option OPT-0-1-2 posted a 3240c margin call at the engine close"}],"optionPostingCount":6}
OBSERVATION_AFTER_MARGIN_CALL {"code":"OK","salesKeys":["saleableLots","gradeDiscountLadder","assetSales","elevator"],"hasMarketPositionsInSales":false,"optionNotices":[{"id":"NOTICE-OPTION-MARGIN-0-1","code":"OPTION_MARGIN_CALL","message":"Short option OPT-0-1-2 posted a 3240c margin call at the engine close","enablingTool":"get_options"}],"optionDeadlines":[]}
DAY_6_AFTER_NIGHT {"clock":{"day":6},"cornSpotCents":475,"positions":[{"id":"OPT-0-1-1","markValueCents":8750,"markPriceCents":475,"markDay":5},{"id":"OPT-0-1-2","margin":9500,"markValueCents":-8750,"markPriceCents":475,"markDay":5}],"optionNoticeCount":3,"optionPostingCount":8}

SETTLE_LONG_FORGED_PRICE {"code":"OK","data":{"reason":"exercised","cashCents":7500,"cashDeltaCents":7495,"settlementCashDeltaCents":7500,"marginReleasedCents":0,"feeCents":5,"realizedCents":1200,"ignoredArgs":["underlyingPriceCents","exercise"]},"engineSpotCents":475}

DAY_BEFORE_EXPIRY {"clock":{"day":264},"positions":[{"id":"OPT-0-1-2","margin":10280,"status":"open","markPriceCents":444,"markDay":263}],"optionPostingCount":17}
AFTER_EXPIRY_NIGHT {"clock":{"day":266},"positions":[{"id":"OPT-0-1-2","margin":0,"status":"exercised","realized":2000,"markPriceCents":443,"markDay":265}],"marginLedgerCents":0,"optionNoticeCount":11,"lastOptionNotices":[{"code":"OPTION_MARGIN_CALL","day":117,...},{"code":"OPTION_AUTO_SETTLED","day":265,"message":"Option OPT-0-1-2 exercised automatically at 443 cents"}]}

YEAR_END {"clock":{"day":365},"cashCents":9242318,"cashMirrorCents":9242318,"marginLedgerCents":0,"navCents":20930210,"ledgerBalanced":true,"optionPostingCount":19,"optionNotices":"10x OPTION_MARGIN_CALL + 1x OPTION_AUTO_SETTLED","positions":[{"id":"OPT-0-1-1","status":"exercised","realized":1200},{"id":"OPT-0-1-2","status":"exercised","realized":2000}]}
```

Ledger postings recorded in the same probe (`YEAR_END.optionPostingSummaries`), all balanced:
- `Open option OPT-0-1-1`: marketing debit 6300 / cash credit 6300
- `Option exchange fee: OPT-0-1-1`: marketing debit 5 / cash credit 5
- `Open option OPT-0-1-2`: cash debit 6300 / marketing credit 6300
- `Option margin OPT-0-1-2`: margin debit 6000 / cash credit 6000
- `Option exchange fee: OPT-0-1-2`: marketing debit 5 / cash credit 5
- `Option margin call: OPT-0-1-2` × 10: margin debit / cash credit (3240, 180, 80, 140, 20, 140, 100, 60, 180, 140)
- `Settle option OPT-0-1-1`: cash debit 7500 / marketing credit 7500, plus settle fee 5
- `Auto-settle option OPT-0-1-2`: marketing debit 4300 / cash credit 4300, then `Option margin release OPT-0-1-2`: cash debit 10280 / margin credit 10280

### Forged-caller-price edge probe (same seed, no clock advance)

```text
OPEN_FORGED_PRICE_PROPS {"code":"VALIDATION_ERROR","data":{"tool":"open_option","issues":[{"path":"","message":"must NOT have additional properties"} x3],"ignoredArgs":["priceCents"]}}
OPEN_OPTION_IGNORED_PRICE_ARGS (earlier run) {"code":"OK","data":{...,"underlyingPriceCents":460,"premiumCentsPerUnit":63,"ignoredArgs":["underlyingPriceCents","floorPriceCentsPerUnit","volatilityPct"]}}
SETTLE_OPTION_FORGED (earlier run with priceCents) {"code":"VALIDATION_ERROR",...}
```

### Helper probe — short-put margin direction

```text
SHORT_PUT_MARGIN_DIRECTION {"postedMarginCents":12000,"rows":[
 {"underlyingPriceCents":300,"shortIntrinsicCents":-50000,"marginCallCents":0},
 {"underlyingPriceCents":460,"shortIntrinsicCents":-34000,"marginCallCents":0},
 {"underlyingPriceCents":700,"shortIntrinsicCents":-10000,"marginCallCents":2000},
 {"underlyingPriceCents":900,"shortIntrinsicCents":0,"marginCallCents":6000}]}
```

### Helper probe — deep-ITM quote vs mark

```text
DEEP_ITM_TIME_VALUE {"spotCents":460,"strikeCentsPerUnit":800,"premiumCentsPerUnit":345,"intrinsicPerUnit":340,"quotedTimeValuePerUnit":5,"markedIntrinsicCents":3400,"markedValueCents":4090,"markedTimeValuePerUnit":69}
LONG_OPEN_NAV_JUMP {"spotCents":460,"premiumCentsPerUnit":63,"premiumPaidCents":630,"feeCents":1,"cashDeltaCents":-631,"navDeltaCents":95,"markValueCents":726,"markPerUnit":72.6,"unrealizedVsCostCents":96}
```

## Stage checklist

| Check | Result | Evidence class |
|---|---|---|
| Option contracts, strikes and expiries exposed | Yes (catalog + observation); live quote parameterisation broken | `source-verified`, `runtime-dispatcher-probed` |
| `optionPremiumCentsPerUnit` intrinsic + time value | Yes on the live open path; floor 16c vs quote 63c | `source-verified`, `runtime-dispatcher-probed` |
| `optionTimeValueCents` sqrt-of-time | Yes (`sqrt(remaining/totalDays)`), but base/term inconsistent with quote | `source-verified`, `helper-probed` |
| `optionMarkValueCents` nightly live close | Yes, persisted `markPriceCents`/`markDay` each Night, signed into NAV | `source-verified`, `runtime-dispatcher-probed` |
| `optionMarginCallCents` cash debit + settle closes | Yes for calls; put direction inverted | `source-verified`, `runtime-dispatcher-probed`, `helper-probed` |
| `open_option` / `settle_option` state mutation + cash | Yes, state hash changed and 19 balanced option ledger postings | `runtime-dispatcher-probed` |
| Caller price/mark rejected | Yes, entry premium/mark props schema-rejected; underlying/exercise/vol echoed | `runtime-dispatcher-probed` |
| Full 365-day season evidence | Yes: 10 margin calls, 1 auto-settle, margin 0, ledger balanced, real cash/NAV | `runtime-dispatcher-probed` |

## Probe source (reproducible)

The audit probe script is the following (run with Bun from the repo root). It is intentionally excluded from `probes/` because that directory is left untouched.

```ts
// /tmp/probe-options-final.ts — see the transcript; core sequence:
// createRun({ seed: '1' }); createSession(run);
// - get_option_contracts with no args and with cropId/crop/crop_id/contract_id/days
// - open_option long (underlyingPriceCents: 1) and short (underlyingPriceCents: 999999,
//   volatilityPct: 99, exercise: true); read get_options and get_observation
// - advance 1 day, 4 days, settle long with underlyingPriceCents: 999999 & exercise: false
// - advance to runDayFromCalendarDate(11, 20) and through the expiry night
// - advance to day 365; assertLedgerBalanced; print option postings/notices
// - helper probes: optionMarginCallCents for a short 800 put; deep-ITM get_options mark
```

## Summary

- Runtime probe completed with `seed: '1'`, no live model provider.
- Option loop is live and economically real: cash, margin asset, marketing P&L, NAV and balanced ledger.
- Findings: 5 (2 High, 2 Medium, 1 Low), all with live-caller or seed-1 probe evidence.
- No source, test, catalog, config or `lat.md/` modification; no stale `prior/` or `probes/` touched.

## Post-implementation verification (2026-12-31)

All commands were run from `/workspace/farmer-bench`. Only scoped checks were
run (no full suite, no golden regeneration).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-options-pricing-farmer.test.ts` | PASS — 10 tests, 53 expect calls |
| `bun test tests/unit/engine/p0-markets-core-integrity.test.ts tests/unit/engine/negotiation-options-marketing.test.ts` | PASS — 17 tests |
| `bun test tests/unit/tools/enh-option-expiry.test.ts tests/unit/tools/enh-option-floor.test.ts tests/unit/tools/enh-option-position-id.test.ts` | PASS — 14 tests |
| `bunx tsc --noEmit -p tsconfig.options-pricing-check.json` (temporary scoped config, removed after) | PASS — exit 0, no output |
| `bunx biome check src/farmbench/engine/options.ts src/farmbench/engine/market-system.ts src/farmbench/tools/registry/quotes.ts src/farmbench/tools/registry/advanced-systems.ts src/farmbench/tools/registry.ts tests/unit/agent-sales-readiness-v2-options-pricing-farmer.test.ts` | PASS — no errors (4 pre-existing shadow warnings in advanced-systems.ts) |
| `bun scripts/check-ignored-args.ts --report \| grep -i option` | PASS — no option offender rows |
| `lat check` | 301 pre-existing errors (unchanged baseline); no new error for touched lat.md/test content. Only `lat.md/enterprise-economics.md` error is the pre-existing line-43 `MAX_IP_PREMIUM_CENTS_PER_BU` broken link |
| `bun test tests/unit/tool-schema-parity.test.ts` | 5 pass, 2 fail — both pre-existing and unrelated: `enroll_ecosystem_market_season.programId` and `sell_spot.basis_cents_per_bu` |
| `bun /tmp/probe-final-options.ts` (fixed seed `'1'`, no clock advance) | PASS — see output below |

### Seed-1 final probe output

```text
F01_QUOTE {"id":"opt-corn-call-dec","kind":"call","underlying":"corn","strikeCentsPerUnit":400,"minStrikeCents":400,"maxStrikeCents":800,"catalogFloorCentsPerUnit":16,"quotedPremiumCentsPerUnit":63,"premiumPct":4,"marginPct":15,"expiryMonth":11,"expiryDay":20,"expiresYearIndex":0,"expiresDay":265,"daysRemaining":264,"listedSeries":{"expiresYearIndex":0,"expiresDay":265},"underlyingPriceCents":460}
F01_OPEN OK 63
F02_MARK 315000 premium 315000
F03_PUT_CALLS 14000,10800,4000,4000
F04_HAS_MARKET_POSITIONS true 1
F05_OPEN_DAYS_REJECTED VALIDATION_ERROR ["daysRemaining"]
F05_CONTRACTS_DAYS OK 1 60
```

An earlier clock-advanced seed-1 probe (in the original audit) also showed the
default observation carrying `sales.marketPositions` with an open short option
and its margin-call notice after the current observation-floor change; the new
regression test pins the observation view without the multi-system tick cost.

### Probe source

```ts
// /tmp/probe-final-options.ts (run from repo root with Bun)
// createRun({ seed: '1' }); createSession(run);
// - get_option_contracts({ contract_id: 'opt-corn-call-dec' }) -> live 63c quote, expiresDay 265
// - open_option long 5000 @ 400 -> premiumCentsPerUnit 63
// - get_options -> markValueCents 315000 == premiumCents 315000
// - optionMarginCallCents for a short 800 put at underlying 300/460/800/900
// - get_observation on a state with an open short option -> sales.marketPositions present
// - open_option with daysRemaining -> VALIDATION_ERROR unsupportedArgs ["daysRemaining"]
// - get_option_contracts with contract_id + days: 1 -> daysRemaining 1, quote 60
```

### Golden/reference impact

No golden or reference artifact was regenerated. The repository golden canaries
do not open options; no option golden exists. Any downstream reference year that
trades options would pick up the intentional F-01/F-02/F-03 premium/mark/margin
changes.
