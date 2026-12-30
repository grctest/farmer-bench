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
