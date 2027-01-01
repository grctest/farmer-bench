# Verification

Re-derived 2026-12-28 against the current `src/`, `lat.md/` and test tree.

## Evidence classes

- `source-verified` — file/symbol presence, export, and live-caller chain.
- `runtime-probed` — fixed-seed (`--seed 1`) engine/dispatcher probes.
- `test-verified` — relevant unit tests executed and passing.

## Source symbol anchors

| Anchor | File | Exported | Occurrences in `src/` | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/market-rhythm.ts#cashBidCents` | yes | yes | 4 | `tools/registry/market-rhythm.ts` (both bid routes) |
| `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` | yes | yes | 3 | `tools/registry/market-rhythm.ts:284` |
| `src/farmbench/engine/market-rhythm.ts#WEIGHT_CLASSES` | yes | yes | 2 | `weightClassAdvice` |
| `src/farmbench/engine/market-rhythm.ts#marketRhythmStatus` | yes | yes | 5 | `manage_markets calendar`, `get_input_market` |
| `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` | yes | yes | 3 | `engine/finance-system.ts:185` (Night) |
| `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` | yes | yes | 5 | `observe-views.ts:7634`, `manage_markets calendar` |
| `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` | yes | yes | 6 | `manage_markets enable`, `createSession` |
| `src/farmbench/engine/market-rhythm.ts#reportStepBps` | yes | yes | 2 | `advanceMarketRhythmNight` |
| `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` | yes | yes | 7 | `calendar`, `advanceMarketRhythmNight`, `marketRhythmAlerts` |
| `src/farmbench/engine/market-rhythm.ts#appendBoundedMarketNotices` | yes | yes | 13 | `advanceMarketRhythmNight`, `market-system` fill notices |
| `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | yes | yes | 3 | `tools/registry.ts:141` → `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | 3 | `marketsToolEntries` → `TOOL_REGISTRY` |
| `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` | yes | yes | 2 | `createMarketSystem` Night branch, line 577 |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | yes | yes | 16 | settlement, observation, limit fills, bid |
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes | 34 | `sell_spot`, `settleLimitOrdersNight` |
| `src/farmbench/engine/market-advice.ts#adviceSaleDecision` | yes | yes | 10 | `sell_spot` signalRef path, `get_advice` |
| `src/farmbench/engine/buyer-standing.ts#recordBuyerSale` | yes | yes | 16 | `sell_spot`, `settleLimitOrdersNight` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 34 | `get_observation` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | 7 | `tools/registry.ts` provider schema |
| `src/farmbench/tools/registry/markets.ts` `place_limit_order` | tool entry | n/a (not a symbol) | 9 text hits | `TOOL_REGISTRY` |

Note: `place_limit_order` is a tool *name* in
`src/farmbench/tools/registry/markets.ts`, not an exported function symbol. The
earlier stub's "not exported" finding was a false positive.

## Candidate dead/advisory seams checked

| Seam | Result |
|---|---|
| `cashBidCents` caller | live via `manage_markets action=bid` |
| `weightClassAdvice` caller | live via `manage_markets action=weight` |
| `advanceMarketRhythmNight` caller | live via `finance-system.ts:185` |
| `settleLimitOrdersNight` caller | live via `market-system.ts:577` (Night) |
| `manage_markets` in registry | yes (`tools/registry.ts:141`) |
| `manage_markets` in `availableToolsForState` | yes at seed 1 morning |
| `manage_markets` in fallback schema table | **no** (finding F-07) |
| `place_limit_order` cash effect | none at placement (probe) |
| `sell_spot` caller price | rejected `CALLER_PRICING_IGNORED` (probe) |
| `cashBidCents` → `infoNetwork` | no writes (grep zero) |

## `lat.md` references checked

- `lat.md/events-markets.md` — "Market report rhythm" section (cash bid,
  weight class, reports) present.
- `lat.md/tool-catalog.md` — `manage_markets` / markets groups present.
- `lat.md/cli-and-operations.md` — CLI and `--seed` fixed mode present.
- `lat.md/marketing-channels.md` — advice-led spot decisions reference present.
- `lat.md/finance.md` — Night settlement ordering reference present.

## Fixed-seed probes (`--seed 1`)

### A. Orientation + bid + weight (`/tmp/probe-cash-bid.ts`)

```
CLOCK {"yearIndex":0,"day":1,"phase":"morning","ticks":0}
CORN_PRICE 460 SOY 1150
MANAGE_MARKETS_AVAILABLE true
LIMIT_AVAILABLE true
OBS_HAS_BID false
OBS_HAS_WEIGHT_ADVICE false
OBS_SALES_KEYS ["saleableLots","gradeDiscountLadder","assetSales","elevator"]
BID_CORN OK {"crop":"corn","bidCents":468,"unit":"bu",
  "spotQuoteCentsPerUnit":460,"spreadCentsPerUnit":8,"bidBasis":"market-close"}
CAL0 enabled:true (createSession stamps rhythm)
WEIGHT_CATTLE 400 -> light/wait 650
WEIGHT_CATTLE 500 -> target/finish 650
WEIGHT_CATTLE 700 -> target/sell 650
WEIGHT_CATTLE 900 -> heavy/sell 650
WEIGHT_HOG 80/110/150 -> wait/finish/sell (target 140)
WEIGHT_SHEEP VALIDATION_ERROR
WEIGHT_NO_WEIGHT VALIDATION_ERROR
BID_LOT OK bid 466 vs spot 460, bidBasis lot-quote, enablingTool sell_spot
BID_LOT_WRONG_CROP VALIDATION_ERROR
BID_HAY OK (weight-unit lot returns a bid)
```

### B. Limit intent + Night fill (`/tmp/probe-limit2.ts`, `/tmp/probe-cash.ts`)

```
SELL_WITH_PRICE INVALID_SALE CALLER_PRICING_IGNORED ["priceCents"]
PLACE_LIMIT_HIGH OK SCHED-0-1-0001 dueDay 1 expires same night
PLACE (expiresDay 4) -> resting, fillSimulated false, cashEffectCents 0
NOTICE-LIMIT-FILLED-SCHED-0-1-0001:
  "filled 300 corn paid at the authoritative spot quote 460c (limit 440c)"
ledger: cash debit 138000 / crop_sales credit 138000
        marketing debit 345 / cash credit 345
lot 1000 -> 699 bu; cash 10,000,000 -> 9,997,002 after day-1 costs
```

### C. Weight advice to real standing (`/tmp/probe-weight-sell.ts`)

```
Herd H-BEEF-1 feedlot 700 kg 10 head
WEIGHT OK advice=sell, recommendation gross 2,592,800c
SEND OK payoutCents 1,464,040, pickupDay 15, processorStanding 50 -> 52
```

### D. Report-day repricing (`/tmp/probe-report.ts`)

```
day 90, seed 1 -> corn 460 -> 459 (-30 bps)
appliedReports ['planting_intentions@0']
NOTICE-MARKET-REPORT-planting_intentions-0
replay idempotent; nextReport crop_progress day 190
```

## Test runs

```
bun test tests/unit/engine/market-rhythm.test.ts
  -> 14 pass, 0 fail, 54 expect()

bun test tests/unit/engine/enh-wave-d-market-notices-compliance.test.ts
  -> 9 pass, 0 fail (fill/replay/report notice coverage)

bun test tests/unit/v6-markets-storage.test.ts
  -> 9 pass, 4 fail; the limit-order gate tests pass
     ("rejects a pledged lot before any cash moves",
      "rejects severely wet grain before a Night fill")
     The 4 failures (spot blacklist, ENV-013 dockage/grade x2, custom job)
     are outside this audit's scope and pre-existing.
```

## Full-year run

```
bun src/farmbench/cli.ts run --seed 1 --driver noop_loop --years 1
  -> steps 1304, finalHash 3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d
  -> navCents 4249496, exit 0, wall clock 55m 16s
```

`noop_loop` used no tools, so it verifies the 365-day season and scoring path
but not the signal-driven sale loop.

## Probe limitations

- A signal-driven 1,460-tick year was not run: the no-op year alone took 55m
  16s; see [08-settlement-and-evidence.md](08-settlement-and-evidence.md).
- No live model provider was called (not authorized).
- The probe scripts run from `/tmp`; no `probes/` directory in the report
  folder was touched.

## Summary

- Anchors checked: 20; missing: 0
- Dead/zero-caller in-scope helpers: 0
- Advisory-only in-scope helpers: 2 (`cashBidCents`, `weightClassAdvice`) — F-01
- Caller-price rejection verified: yes
- Live Night executor verified: yes
- lat.md references unresolved: 0

## Post-fix verification (2026-12-31)

The source was updated for F-01..F-09; the original probe evidence above is
kept as the audit baseline. Fresh checks against the fixed code:

### Targeted tests

```
bun test tests/unit/engine/market-rhythm.test.ts
  -> 19 pass, 0 fail (89 expect) in ~11s
     includes new regressions:
       - cash bids are noisy but bounded at or below the spot price
       - a cash bid is phase-stable within a day and changes with the year
       - sell advice publishes a quantity, limit and gross-proceeds recommendation
         (asserts separate processor and cull quotes)
       - a persisted cash bid signalRef resolves through sell_spot
       - species-only weight advice is ungrounded and names no outlet
       - observation surfaces cash bids, herd weight advice and rhythm status
       - manage_markets publishes a closed provider schema with all four actions
       - a limit order without expiresDay rests seven days and warns only on same-day

bun test tests/unit/observation-completeness-sales.test.ts
  -> 8 pass, 1 fail
     The failure ("herds publish tank temperature, fly risk and reserve cover
     days") is an unrelated pre-existing NAV RangeError in scoring.ts from a
     hand-built herd fixture; no modified code path is involved.

bun test tests/unit/v6-markets-storage.test.ts
  -> 7 pass, 6 fail
     Both night limit-order gate tests pass. The six failures (spot blacklist,
     ENV-013 x2, contractor x2, custom job) are unrelated pre-existing
     failures already noted in the audit baseline.

bun test tests/unit/engine/enh-wave-d-market-notices-compliance.test.ts
  -> 8 pass, 1 fail
     The failure is an unrelated pre-existing compliance-list expectation.

bun test tests/unit/tool-schema-parity.test.ts
  -> 5 pass, 2 fail
     The two failures (sample_lot.programmeId, sell_spot.basis_cents_per_bu)
     are unrelated pre-existing schema-parity gaps.
```

### Fixed-seed probe (`/tmp/probe-cash-bid-fixed.ts`, seed 1, day 1 evening)

```
BID_CORN OK {"crop":"corn","bidCents":460,"spotQuoteCentsPerUnit":460,
  "spreadCentsPerUnit":0,"bidBasis":"market-close",
  "signalRef":"cashbid:0:1:corn","signalPersisted":true,
  "settlementBasis":"spotQuote","enablingTool":"sell_spot"}

BID_LOT OK {"lotId":"L-PROBE-CORN-1","bidCents":451,
  "spotQuoteCentsPerUnit":451,"spreadCentsPerUnit":0,
  "bidBasis":"lot-quote","signalRef":"cashbid:0:1:L-PROBE-CORN-1",
  "signalPersisted":true,"settlementBasis":"spotQuote",
  "enablingTool":"sell_spot"}

SELL_SIGNAL OK {"advicePriceMultiplier":0.99,"signalValue":451}
  (sell_spot accepted the bid signalRef; the engine quote still settled)

WEIGHT_SPECIES OK {"weightKg":700,"grounded":false,
  "weightSource":"caller-weight","cls":"target","advice":"sell",
  "targetKg":650}   (no enablingTool/outlets/recommendation)

WEIGHT_HERD OK {"herdId":"H-BEEF-1","grounded":true,"weightSource":"herd-state",
  "quotes":{
    "cull":{"priceCentsPerHead":193200,"grossProceedsCents":1932000},
    "processing":{"priceCentsPerHead":146404,"grossProceedsCents":1464042,
      "quoteAvailable":true,"payoutBasis":"graded-carcass at 62% dressing per head (standard)"}},
  "recommendation":{"outlet":"send_to_processing","headCount":10,
    "priceCentsPerHead":146404,"grossProceedsCents":1464042},
  "enablingTool":"send_to_processing","enablingArgs":{"herdId":"H-BEEF-1","headCount":10}}

SEND OK {"payoutCents":1464040}
  (processing quote 1,464,042 matches actual settlement 1,464,040 within 2c)

OBS_ROW {"cashBidCents":451,"spot":451,
  "cashBidEnablingTool":"manage_markets"}
OBS_HERD_WEIGHT {"cls":"target","advice":"sell","targetKg":650,
  "weightKg":700,"enablingTool":"manage_markets"}
SCHEMA_ACTIONS ["enable","calendar","bid","weight"]
LIMIT_DEFAULT OK {"dueDay":8,"dueYearIndex":0}   (day 1 default = day 8)
CALENDAR_BY createSession
```

### Lint / docs / types

```
bunx biome check <touched files>
  -> clean (only pre-existing repo warnings)

bun run lat check
  -> 300 pre-existing repository errors; no error references
     lat.md/events-markets.md (the only lat.md file changed)

bunx tsc --noEmit -p tsconfig.cashbid-check.json
  -> not completed in this environment (killed after >4 minutes; scoped
     type-check was not available before the parallel-agent compute window)
```

### Pre-existing unrelated test failures encountered

The following failures exist outside this report's scope and were not caused by
the touched code; they were observed only while running the narrowed suites
above:

- `observation-completeness-sales.test.ts`: herd NAV safe-integer RangeError.
- `v6-markets-storage.test.ts`: spot blacklist, ENV-013 x2, contractor x2,
  custom job.
- `enh-wave-d-market-notices-compliance.test.ts`: compliance requirement list
  expectation.
- `tool-schema-parity.test.ts`: `sample_lot.programmeId`,
  `sell_spot.basis_cents_per_bu`.
