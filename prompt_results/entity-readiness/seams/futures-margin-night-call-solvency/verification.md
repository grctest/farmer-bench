# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `finance.md#Night settlement`,
`finance.md#Credit and debt`, `enterprise-economics.md#Options and negotiation`
and `scoring.md`.

## What was verified (source-verified)

- `buy_futures`/`close_position`/`deposit_futures_margin` handlers
  (`tools/registry/markets.ts:1113-1385`).
- `futuresSettlementEntries` (`market-system.ts:1197-1239`),
  `futuresMaintenanceFloorCents` (`:1247-1256`),
  `depositFuturesMargin` (`:1263-1352`), `enforceFuturesMaintenance`
  (`:1356-1451`), `futuresMarginAssetCents` (`:1486-1490`),
  `markFuturesToMarket` (`:1970-1992`), `settleExpiredFutures` (`:2000-2087`),
  `postOptionMarginCalls` (`:2124-2180`), and the Night order (`:552-565`).
- The agent-facing position view (`engine/observe-views.ts:954-1010`).
- NAV margin bucket (`scoring.ts:851`, `:1063-1068`) and obligations
  (`:1575-1600`).
- Option margin shortfall (`options.ts:541-560`).

## What could not be verified

- Any runtime behaviour: whether a seeded 365-day run opens a futures position,
  triggers a call, or crosses the year boundary. Source reads establish the
  logic; they cannot prove a dispatcher path succeeds.
- The exact mark path for every crop (calibration provisional per source).
- Full state invariants for futures positions (read, not executed).

## CLN-01 and SM-03 re-check (historical caveats)

- CLN-01: no overnight distress-fee compounding was found in these paths; the
  margin settlement is once per position lifecycle and the distress fee is
  year-marked (`credit.ts:595-631`).
- SM-03: no NAV-delta mismatch was found in the margin bucket: the margin
  account is counted once (`scoring.ts:851`). The remaining label drift
  (option margin in the futures bucket) is F5.

## Commands / queries used

```text
futuresMaintenanceFloorCents|futuresSettlementEntries|futuresMarginAssetCents
depositFuturesMargin|FUTURES_MARGIN_ENABLING_TOOL|FUTURES_MARGIN_CURE_DAYS
marginCallDeadlineDay|marginCallYearIndex|enforceFuturesMaintenance
markFuturesToMarket|settleExpiredFutures|postOptionMarginCalls
buy_futures|close_position|deposit_futures_margin
FUTURES_INITIAL_MARGIN_RATE|FUTURES_MAINTENANCE_MARGIN_RATE
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all six findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | FMN-01 the prompt's resolved notes (exposed top-up, once-per-position mark, balanced payable leg, expiry removes positions) were re-checked |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.
