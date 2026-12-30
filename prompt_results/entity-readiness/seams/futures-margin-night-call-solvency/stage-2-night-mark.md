# Stage 2 — Night mark

Scope: the Night pass marks each futures position once with a deterministic
engine mark, and settlement entries are posted once.

## Result — Fully functional (`source-verified`)

## End-to-end trace

| Element | Evidence |
|---|---|
| Public tool | `get_futures_positions` (`src/farmbench/tools/registry/quotes.ts:709-758`), `get_futures_curve` (`quotes.ts:174-206`) |
| Handler | none needed to mark; the mark is a Night state write |
| Mutation | `markFuturesToMarket` (`src/farmbench/engine/market-system.ts:2247`) writes `markCents`, `unrealizedCents`, `marginFloorCents`, `lastMarkYearIndex`, `lastMarkDay` for every position |
| Night caller | `createMarketSystem` (`market-system.ts:571-579`): `settleExpiredFutures` → `markFuturesToMarket` → `enforceFuturesMaintenance` |
| Mark authority | `futuresMarkPriceCents` — the same term-structure quote used at entry and close; `futuresMarkOf` (`market-system.ts:2136`) computes P&L and floor |
| Observation | `get_futures_positions` recomputes mark/P&L from `futuresMarkPriceCents`; `Observation.sales.marketPositions` publishes `markCents`, `unrealizedCents`, `maintenanceFloorCents`, `equityCents`, `marginCallRisk` |
| Ledger effect | none on the mark (memo only); `futuresSettlementEntries` run once at close/expiry/liquidation (see stage 4/5) |
| Symbols | `markFuturesToMarket`, `futuresMarkOf`, `futuresMarkPriceCents`, `futuresSettlementEntries`, `settleExpiredFutures` |
| Evidence class | `source-verified` |

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass — `get_futures_positions` and the observation slice exist |
| Reachable | Pass — mark runs unconditionally at every Night with a position |
| Executed | Pass — exactly one `markFuturesToMarket` call per Night; positions are mapped once |
| Effective | Pass — mark comes from `futuresMarkPriceCents`, never a caller amount |
| Observable | Partial (cross-cutting `FMN-06`/`FMN-07`/`FMN-08`); the MARGIN_CALL notice carries the deadline and `deposit_futures_margin` |
| Settled and durable | Pass — the mark is persisted; `settleExpiredFutures` removes expired positions before the mark/enforcement pass, so expiry and forced liquidation cannot double-post (`market-system.ts:2277-2360`) |
| Repeatable | Pass — `FUTURES-EXPIRY:<id>` and `FUTURES-LIQUIDATION:<id>` once keys; removal prevents a second settlement |

## Notes

- `nightlyPositionMarks` (`market-system.ts:2231`) is documented in
  `lat.md/finance.md` but has only test callers; the live equivalent is
  `markFuturesToMarket` plus the two readouts (`FMN-11`).
- Historical only: the older committed probe artifact
  `prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.out`
  shows a deadline moving 7 → 8 on consecutive Nights (a prior re-arm defect).
  The current code guards re-arming with
  `if (position.marginCallDeadlineDay === undefined)`, so that specific defect
  is not present in current source.
