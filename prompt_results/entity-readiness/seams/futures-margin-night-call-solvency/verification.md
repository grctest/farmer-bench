# Verification

Re-derived on 2026-12-29 from the current `src/` tree. No runtime probe, no
`bun test` and no full check chain were run.

## Probe configuration

- Seed: `1`
- Ruleset: `realism_v1`
- Opening scenario: default `buildStartingState(catalog)`
- Horizon: 365 days / 4 phases per day (1,460 ticks)
- Status: **not executed** — source-only verification

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | all findings and traces below |
| `committed-artifact` | historical probe output used only to suggest probes |
| `runtime-probed` | none |

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` | yes | yes | `enforceFuturesMaintenance`, `depositFuturesMargin`, readouts |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes | `close_position`, `settleExpiredFutures`, `enforceFuturesMaintenance` |
| `src/farmbench/engine/market-system.ts#futuresMarginAssetCents` | yes | yes | `scoring.ts:collectRawSums`, `observe-views.ts` |
| `src/farmbench/engine/market-system.ts#depositFuturesMargin` | yes | yes | `tools/registry/markets.ts#deposit_futures_margin` |
| `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL` | yes | yes | `enforceFuturesMaintenance` notice |
| `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS` | yes | yes | `enforceFuturesMaintenance`, `invariants.ts` |
| `src/farmbench/engine/market-system.ts#markFuturesToMarket` | yes | yes | `createMarketSystem` Night branch |
| `src/farmbench/engine/market-system.ts#settleExpiredFutures` | yes | yes | `createMarketSystem` Night branch |
| `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` | yes | yes | `createMarketSystem` Night branch |
| `src/farmbench/engine/market-system.ts#nightlyPositionMarks` | yes | yes | **test-only** (FMN-11) |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | public tools / scoring |
| `src/farmbench/engine/scoring.ts#collectRawSums` | yes | yes | `computeNav` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | state validation |
| `src/farmbench/tools/registry/markets.ts#buy_futures` | yes | yes | registry |
| `src/farmbench/tools/registry/markets.ts#close_position` | yes | yes | registry |
| `src/farmbench/tools/registry/markets.ts#deposit_futures_margin` | yes | yes | registry |
| `src/farmbench/tools/registry/quotes.ts#get_futures_positions` | yes | yes | registry |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | observation builder |

## Night ordering verified

`createMarketSystem` (`src/farmbench/engine/market-system.ts:571-579`):

1. `settleDueProcessing`
2. `postFlowerCoolerOperatingCost`
3. `applyDeliveryWindowMisses`
4. `settleExpiredFutures`
5. `markFuturesToMarket`
6. `enforceFuturesMaintenance`
7. `settleLimitOrdersNight`

Expired positions are removed before the mark/enforcement pass, so expiry and
liquidation cannot both settle the same position.

## Gate matrix

| Gate | Stage 1 | Stage 2 | Stage 3 | Stage 4 | Stage 5 |
|---|---|---|---|---|---|
| Exposed | pass | pass | pass | pass | pass |
| Reachable | pass | pass | pass | pass | pass |
| Executed | pass | pass | pass | pass | pass |
| Effective | pass | pass | pass | pass | pass |
| Observable | partial | partial | partial | fail | partial |
| Settled and durable | pass | pass | pass | pass | pass |
| Repeatable | pass | pass | pass | fail | pass |

## Defect checks (source-verified)

| Id | Verification |
|---|---|
| FMN-02 | `INVALID_DEPOSIT` occurs only at `market-system.ts:1352`; absent from `tool-codes.ts`; `dispatcher.ts:1615` converts it to `HARNESS_ERROR` |
| FMN-03 | `market-system.ts:1441-1442` `continue`s on `equity >= floor` without clearing call fields |
| FMN-04 | `market-system.ts:1443-1445` `clock.yearIndex !== marginCallYearIndex` marks overdue |
| FMN-05 | `market-system.ts:1363` posts with no `onceKey`; tool schema has no idempotency key |
| FMN-06 | `observe-views-slices.ts:119-185`: `marketPositions` not in `SALES_SLICE_FLOOR`, pruned near the end |
| FMN-08 | `observe-views.ts:1853-1868` prefers persisted `unrealizedCents` over the live mark |
| FMN-09 | `lender.ts:1133-1145` omits the `margin` account from `currentAssetsCents` |
| FMN-07 | `quotes.ts:753` → `close_position`; `observe-views.ts:1948` → `buy_futures` |
| FMN-10 | `tools/registry/finance.ts:267-305` has `futures_expiry` only; `obligations-night.ts:66` has no payables row |
| FMN-11 | `nightlyPositionMarks` referenced only by `tests/unit/engine/enh-lending-desk.test.ts` |
| FMN-12 | `markets.ts:1678` default `deliveryDay` to `state.clock.day` |
| FMN-13 | `markets.ts:1642` finite-only quantity check |
| FMN-14 | no unit test invokes `deposit_futures_margin` (registry inventory only) |

## Resolved / not re-reported

- `deposit_futures_margin` is exposed at `src/farmbench/tools/registry/markets.ts:1846`
  with schema keys `positionId`, `amountCents` and aliases, and the notice names it.
- `futuresMaintenanceFloorCents` is standing-aware (neutral at 50) and is the
  same function called by the enforcement and both readouts.
- `futuresSettlementEntries` is balanced in every branch, including an
  `accounts_payable` leg for an uncovered loss.
- `settleExpiredFutures` removes settled positions and `close_position` removes
  closed ones, so a position cannot settle twice.
- `computeNav` counts `futuresMarginAssetCents` once inside the `margin` bucket,
  at par in both bases.

## Not verified

- No fixed-seed dispatcher probe was executed, so runtime dispatcher success,
  seed-1 profitability and end-to-end notice timing are not claimed.
- No `bun test` run; test presence was checked by static reference only.

## Historical artifacts consulted

- `prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.out`
  (`committed-artifact`) — shows the older re-arming deadline behaviour, used
  only to suggest probes; current source has the `=== undefined` guard.
