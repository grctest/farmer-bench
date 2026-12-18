# Stage 5 — Settlement

**Header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not
re-probed.

**Stage verdict: Partially functional.** Information costs post exactly once and survive
tick/year boundaries, reconciling with cash and the NAV `sensors` bucket. The generic
advice signal can move a `sell_spot` price inside a published ±1% cap, and basis/HTA
signals can lock contract terms. But there is no handler that turns the *purchased
portfolio* into a state-priced sale-timing or input decision, and the value-of-information
readout is explicitly descriptive only (F110-01).

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed / Settled | `buy_sensor` | `infoEconomyToolEntries` 79, phase `*` | `payCash(state, cost, 'Sensor purchase: <id>', 'equipment')` | Debit `equipment`, credit `cash`; `finance.cashCents` recomputed from `accountBalanceCents` | One posting per accepted call; duplicate guard prevents a second active unit | `get_sensors` echoes cost and `catalogAuthority` | Cash down once; `scoring.ts#sensorCapitalCents` adds the same catalog cost to the `sensors` NAV bucket while active | source-verified | Functional |
| Executed / Settled | `subscribe`, `run_strip_trial`, `get_advice` | Orders 80 / 82 / 54, phase `*` | `payCash(...,'professional_fees')` (subscribe/trial); `postLedgerEntry` direct in `get_advice` | Debit `professional_fees`, credit `cash` | One posting each; `get_advice` dedupes same-day source/topic via `adviceRequestKey` | Result reports `costCents`, `publishedCostCents`, `subscriptionWaiver` | Cash down once; subscriptions/trials are expensed, no NAV asset | source-verified | Functional |
| Settled / durable | tick and year boundary | — | `finance-system.ts#createFinanceSystem` calls `settleStripTrialsNight`, `advanceAdviceNight`, `advanceConsultationNight` | Information records persist in `extendedSystems.infoNetwork` and `state.sensors`/`state.stripTrials`/`state.forecasts` | `assertStateInvariants` validates sensors, trials, advice reads; inclusive `infoNotExpired` drives expiry | — | NAV assembled by `scoring.ts#computeNav` → `#collectRawSums` → `#assembleNav`; `sensors` is a published bucket with `NAV_BUCKET_BASES` basis | source-verified | Functional |
| Marketing settlement (generic advice rail) | `sell_spot(signalRef)`, `sign_marketing_contract(signalRef)`, `price_hta(signalRef)` | `markets-tool-sell-spot.ts#sellSpotToolEntries` order 22 phase `E`; `markets.ts#marketsToolEntries` basis rail; `marketing-contracts.ts#priceHtaContract` | `adviceSaleDecision` → `adviceSalePriceMultiplier` (bounded by `ADVICE_SALE_PRICE_CAP_BPS = 100`); `adviceBasisLockDecision`; `adviceHtaDecision` | `sell_spot` applies the multiplier to `baseEffectivePrice` before quantity × price settlement; contract rails apply persisted `appliedValue` | Signal must be freshly delivered (`adviceSignalFresh`), correct crop (`ADVICE_SUBJECT_MISMATCH`), and topic-matched; stale/unknown → `STALE_ADVICE`/`UNKNOWN_ID` | Result echoes memo `signal=<ref> topic=… value=…±…` and `appliedCapBps` | Sale books through `sellSpotLot`; price move is inside the published cap | source-verified | Functional for the generic rail |
| Decision consequence (portfolio) | `get_value_of_information`, planting inputs | `infoValueToolEntries` order 85.5, phase `*`, description ends "This is descriptive only." | `get_value_of_information.invoke` publishes sensors, subscriptions, scouting precision, `trialEstimates`, `forecastCalibration` (with price `actual`) and a `pricing` block of costs/enabling tools; no handler reads its output | None | No persisted decision record; `buildObservation` info slice is `ADVISORY_PROJECTION_BASIS`, `settlementInput: false` | VOI readout names enabling tools but never chooses a sale day, quantity share, variety or input rate | No information-specific settlement line or NAV bucket | source-verified | **Partial (F110-01)** |
| Reconciliation | `get_nav_breakdown`, `get_balance_sheet` | observability/finance reads, phase `*` | `scoring.ts#reconcileNavBreakdown`, `#assertNavBreakdownReconciles`; `financial-report.ts` | — | `sensorCapitalCents` uses the catalog lifetime as the single expiry authority; `sensorResidualCents` caps value at purchase cost | `NAV_BUCKET_BASES.sensors = 'basis'` | Cash decrease and sensors bucket increase balance; subscriptions/trials reduce cash with no asset minted | source-verified | Functional |
| Repeatability / economics | second season | — | `subscribe` must be re-bought after 365 days; sensors carry over; trial conclusions are frozen once | — | VOI reports no expected-return delta tied to a decision | — | No run executed; generic committed artifacts are not proof of this persona's profitability | source-verified / committed-artifact | Not established |

## Trace

1. **Exposure.** Information purchases settle through the same tool entries as stage 1;
   the generic advice sale rail is exposed through `sell_spot` and the contract tools.
2. **Reachability.** `sell_spot(signalRef)` requires a delivered, fresh, crop-matched
   signal (`adviceSaleDecision`), which a paid `get_advice` read stages and
   `advanceAdviceNight` delivers.
3. **Execution.** Each information purchase posts one balanced ledger entry. `sell_spot`
   applies `adviceSalePriceMultiplier` to the engine quote inside ±1%; basis/HTA rails
   apply bounded, state-derived values rather than caller prices.
4. **Effectiveness.** The advice rail is generic: its signal value is derived with the
   purchased fidelity (`get_advice` → `fidelityMultiplier` → `adviceObservation`), but the
   resulting decision is only a bounded *price* adjustment. It does not select a sale
   time or quantity share from the portfolio's expected return, and no input/variety
   decision consumes the strip-trial recommendation.
5. **Observation and recovery.** `get_value_of_information` discloses portfolio costs and
   calibration, and `get_nav_breakdown` discloses where the money went. Stale or unknown
   signal references are rejected with explicit codes before state changes.
6. **Settlement and durability.** Information expenses survive ticks and year boundaries
   as ledger postings; sensor residual value is carried in the `sensors` NAV bucket under
   one catalog lifetime authority. No double posting was found for purchases or trial
   settlement.
7. **Repeatability and economics.** Feeds require re-purchase each season; trials settle
   once per record. The missing decision bridge (F110-01) means the information edge is
   not priced into a repeatable, settled marketing or input decision. No runtime run was
   executed, so profitability of this narrow strategy is not established.

## Stage findings

- **F110-01 / INF-01 (High)** — no state-priced sale-timing or input decision consumes the
  purchased portfolio; the VOI readout is descriptive only.
