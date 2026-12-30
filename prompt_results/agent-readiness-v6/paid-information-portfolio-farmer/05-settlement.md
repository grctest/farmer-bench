# 05 — Settlement

**Stage goal (prompt §3.5):** information costs and any resulting marketing
decision post once and reconcile with NAV; a read-only value-of-information
readout is a finding if it never changes a decision.

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks.
No dispatcher probe was run.

**Stage verdict: PARTIAL** — costs post once and reconcile with NAV; the only
decision settlement fed by a purchased asset is the generic, capped paid-advice
rail. The strip-trial CI and `get_value_of_information` remain read-only
(F110-01). The repeated-trial defect is F110-02/INF-02 (Low).

## Evidence matrix

| Gate | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| Post once | `payCash` posts one `postLedgerEntry` debit (account `equipment` for sensors, `professional_fees` for subscriptions/trials/advice) and credits `cash`; cash is re-derived from the ledger (`accountBalanceCents`). | source-verified | `src/farmbench/tools/registry/info-common.ts:55-78`; `src/farmbench/engine/ledger.ts:150,418` |
| Post once (idempotency) | Dispatcher validates tool args (`normalizeToolArgKeys` + `validateToolArgs`) before invoke; a duplicate purchase is rejected by the handlers (duplicate sensor / `ALREADY_ACTIVE`). | source-verified | `src/farmbench/runner/dispatcher.ts:1398-1405`; `src/farmbench/runner/tool-validation.ts:252`; `src/farmbench/tools/registry-types.ts:354`; `src/farmbench/tools/registry/info-economy.ts:340-357,592-608` |
| Survives tick/year | `payCash` mutates `state.ledger` and `state.finance`, which are part of persisted state; subscriptions expire date-derived (`infoNotExpired`), not by an unsafe billing sweep; sensor residual uses the catalogue lifetime. | source-verified | `src/farmbench/engine/info-state.ts:342`; `src/farmbench/engine/info-sensors.ts:174-200`; `src/farmbench/engine/scoring.ts:389-409` |
| NAV reconciliation | `computeNav` includes the `sensors` bucket valued by `sensorCapitalCents` at catalogue cost while unexpired; forced liquidation applies haircut 0.5. | source-verified | `src/farmbench/engine/scoring.ts:389-409,1130-1200` |
| Sell timing/price rail | `sell_spot` accepts a `signalRef`, calls `adviceSaleDecision` and applies `adviceSalePriceMultiplier` to `effectivePrice` (bounded by `ADVICE_SALE_PRICE_CAP_BPS = 100`); the settlement uses that effective price once. | source-verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-192,702-720`; `src/farmbench/engine/market-advice.ts:527-580` |
| Basis / HTA rails | `sign_marketing_contract` price/basis uses `adviceBasisLockDecision`; HTA pricing uses `adviceHtaDecision`; neither reads caller prices. | source-verified | `src/farmbench/tools/registry/markets.ts:977`; `src/farmbench/engine/marketing-contracts.ts:822,872`; `src/farmbench/engine/market-advice.ts:710-719` |
| Weather gate | `storm`/`frost` advice signals gate work orders through `frostHarvestGate` / lightning window; `heat`/`cold` are advisory only. | source-verified | `src/farmbench/tools/registry-work-orders.ts:1019,1076-1145` |
| Information cost is not refunded | Subscriptions have no refund (`refundCents: 0` on cancel); sensors can only be valued at ≤ purchase cost. | source-verified | `src/farmbench/tools/registry/info-economy.ts:541-560`; `src/farmbench/engine/info-sensors.ts:272-284` |
| **Read-only value of information** | `get_value_of_information` description ends "This is descriptive only."; it reports portfolio/confidence/cost/enabling tools and never posts a decision or ledger entry. | source-verified | `src/farmbench/tools/registry/info-value.ts:46,80-90` |
| **No trial input settlement** | `stripTrialVarietyDecision` writes `recommendedVarietyId`/mirrors `varietyId` at Night, but no planting or input handler reads `state.stripTrials`; there is no settled trial-driven input decision. | source-verified | `src/farmbench/engine/strip-trials.ts:329-404`; `rg 'stripTrials' src/farmbench --glob '*.ts'` |
| **Repeat purchase across seasons** | Subscription terms are inclusive 365 days and `activeSubscriptions` excludes expired records; a second season must re-subscribe. Sensor hardware persists for its catalogue lifetime. | source-verified | `src/farmbench/engine/info-subscriptions.ts:103-149`; `src/farmbench/engine/info-sensors.ts:34-79,174-200` |

## Complete trace

| Field | Information purchase | Marketing decision fed by advice |
| --- | --- | --- |
| Public tool / action | `buy_sensor`, `subscribe`, `run_strip_trial`, `get_advice` | `sell_spot`, `sign_marketing_contract`, `price_hta_contract` (`priceHtaContract`), `start_work_order` |
| Exact schema | see stages 1 and 4 | `sell_spot`: `signalRef`; contract/HTA rails: `signalRef`; work order gate: `adviceSignalRef` |
| Registration / predicate | `infoEconomyToolEntries` phase `*` | `marketsToolEntries`, `marketsToolEntries#sell_spot` (order 22), work-order entries |
| Handler | `info-economy.ts` invoke methods | `markets-tool-sell-spot.ts:150-192,702-720`; `markets.ts:977`; `marketing-contracts.ts:822,872`; `registry-work-orders.ts:1019` |
| Engine mutation | `payCash` + `withInfo` | `adviceSaleDecision` → multiplier → `effectivePrice`; contract rate lock via basis/HTA decision |
| Scheduler / Night caller | sensor/subscription expiry is date-derived; `advanceAdviceNight` delivers signals; `settleStripTrialsNight` settles years | no Night settlement for sale — the sale handler posts at the call tick |
| Persisted state & invariants | ledger, finance, `info.sensors`, `info.subscriptionRecords`, `info.adviceReads`, `info.stripTrials` | sale/inventory/contracts state; advice reads validated by invariant (`invariants-sensing-marketing-water.ts:604-630`) |
| Observation / alert | stale advice alert `advice:stale_signal:<signalRef>` with `enablingTool: 'get_advice'`; expired subscription in `get_advice` response | signal decision result; `adviceSaleMemo` |
| Ledger / NAV settlement | `postLedgerEntry` once; `computeNav` sensor bucket; no subscription asset | sale/cash/ledger post once at the effective price; the advice effect is capped at ±1% |
| Exact source symbol | `payCash`, `postLedgerEntry`, `sensorCapitalCents`, `settleStripTrialsNight` | `adviceSaleDecision`, `adviceSalePriceMultiplier`, `adviceBasisLockDecision`, `adviceHtaDecision` |
| Evidence class | source-verified | source-verified |

## Gate findings

- **Settled and durable:** PASS for costs. Every information purchase posts one
  ledger entry, cash is derived from the ledger, costs survive tick and year
  boundaries, and sensor cost reconciles into NAV at catalogue cost with the
  published haircut.
- **Economic effect on marketing:** PARTIAL. A fresh price signal can move the
  `sell_spot` unit price inside the server-owned cap and a basis/HTA signal can
  lock a contract band; a storm/frost signal can gate a work order. These are
  generic paid-advice rails, capped and independent of the portfolio's expected
  return. They do not choose sale timing, quantity, variety or input rate.
- **Read-only value of information:** FAIL as an economic loop.
  `get_value_of_information` never changes a decision; it is a finding under
  F110-01.
- **Trial input settlement:** FAIL. The state-bound `recommendedVarietyId` /
  `varietyId` written by Night has no consumer handler (F110-01).
- **Repeatability / economy:** PARTIAL. Second-season subscription re-purchase
  works (inclusive 365-day term). Identical trials can be restarted repeatedly
  (INF-02, `src/farmbench/tools/registry/info-economy.ts:1053-1076`), so the
  farm can pay repeatedly for the same conclusion.

