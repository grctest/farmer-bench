# Stage 6 — Reputation and standing

**Stage verdict: Partially functional (source-verified).**
**Evidence class: `source-verified`.**

Persisted standing reaches the futures instrument through one term: the
maintenance-floor standing factor in `futuresMaintenanceFloorCents`. A low score
widens the floor (earlier call), a high score narrows it. Nothing on the futures
path writes reputation: a forced margin liquidation or an uncovered loss is not
remembered as a default in the counterparty graph.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Counterparty key table exists and includes a processor key | source-verified | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (`processor: 'processor'`) |
| Reputation read defaults to 50 and is persisted | source-verified | `reputation.ts#DEFAULT_REPUTATION_SCORE`, `#getReputationScore` |
| Standing scales the futures maintenance floor | source-verified | `market-system.ts#futuresMaintenanceFloorCents` → `getReputationScore(state, COUNTERPARTY.processor)`; factor `(1 + (50 − score)/500)` |
| A caller cannot supply the standing | source-verified | no standing/reputation argument on any futures tool |
| Price/terms/service-fee multipliers exist and are live elsewhere | source-verified | `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier`; `market-system.ts#counterpartySalePriceCents`, `options.ts#standingPriceFactor` |
| Default recording exists | source-verified | `reputation.ts#recordDefaultReputation` |
| Default recording is used by forward/credit paths | source-verified | `marketing-contracts.ts` (buyer default), `credit.ts` (loan default) |
| No futures liquidation/expiry path calls `recordDefaultReputation` or `adjustReputation` | source-verified | `market-system.ts#enforceFuturesMaintenance` writes only ledger + notices; no reputation write |
| Living counterparty vocabulary has no dedicated broker key | source-verified | `COUNTERPARTY` contains no `broker` key; futures use `processor` as the proxy |

## End-to-end trace

| Layer | Exact symbol | Behavior | Evidence |
|---|---|---|---|
| Persisted input | `state.reputation.counterparties[COUNTERPARTY.processor]` | Score 0..100, default 50 | source-verified |
| Terms derived | `futuresMaintenanceFloorCents` | `round(notional × 0.06 × standingFactor)` | source-verified |
| Consumers | `enforceFuturesMaintenance`, `depositFuturesMargin`, `get_futures_positions`, `observe-views.ts#buildSalesObservationSlices` | Same floor for call, cure, readout and desk | source-verified |
| Price path | `counterpartySalePriceCents` (non-futures sale) | Uses `reputationPriceMultiplier`; futures use the engine exchange quote (no buyer multiplier) | source-verified |
| Reputation write | (none on futures) | A forced liquidation does not adjust any counterparty score | source-verified |
| Observation | `get_reputation` (community tools) and the futures readout | The floor discloses the effect; no default is disclosed because none is recorded | source-verified |

## What is remembered

- A margin call is remembered as an open `marginCallDeadlineDay` on the
  position and a `MARGIN_CALL` notice.
- A forced liquidation is remembered as a `MARGIN_LIQUIDATION` notice, a ledger
  posting and an `accounts_payable` balance for any shortfall.
- A futures default is **not** written to `state.reputation`, so a later year's
  maintenance floor and any borrower/buyer terms do not reflect it.

## Stage findings

- **FUT-09 (Medium):** a forced liquidation or an uncovered futures loss records
  no reputation/default consequence. The prompt requires "a default is
  remembered": the notice and liability are persisted, but standing is unchanged
  and `recordDefaultReputation` is never reached from futures.

No defect was found in the terms calculation itself: the standing factor is
read from persisted state, defaults to neutral 50, is bounded, and cannot be
supplied by the caller. The use of `COUNTERPARTY.processor` as the broker key
is a modelling shortcut (no broker key exists); it is noted in FUT-09's fix
rather than as a separate finding.
