# Stage 4 — Lag and visit cost (prepaid information feeds)

**Verdict: Partially functional** [source-verified]. `advisedVisitCostCents` waives a covered source's fee and `advisedLagDays` takes the largest covered lag reduction; both are state-derived in `get_advice`, and neither discloses hidden truth. `market_news` and `agronomy_service` deliver real fee/lag value; `weather_premium` delivers a real fee waiver (2,000c) plus a detailed band; `advisory_desk`'s waiver and lag benefits are vacuous because both covered sources already cost 0c and publish `lagReductionDays: 0` (PS-01).

Persona record: seed `3`, ruleset `standard`, opening `standard`, horizon 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `advisedVisitCostCents` and `advisedLagDays` exported from `info-subscriptions.ts` (:176, :194); both called by `get_advice` with the resolved source id (:372, :446, :539). |
| Reachable | pass | Both helpers read persisted active subscriptions and the current `InfoDate`; no caller-supplied fee/lag argument is admitted by the closed `get_advice` schema. |
| Executed | pass | `visitCostCents` decides the cash/ledger charge (:488-498, :628-647); `lagDays` feeds `makePendingAdviceRequest` (:648-680), `stalenessMultiplier` (:580) and the published `dueAt`/`decisionUsableAt` (:748-762). |
| Effective | pass | Fee waiver changes `professional_fees`/`cash` posting; lag reduction changes delivery day and staleness noise. Values come from `PUBLISHED_ADVICE_SOURCES`, never from caller labels. |
| Observable and recoverable | partial | `get_advice` publishes `costCents`, `publishedCostCents`, `subscriptionWaiver`, `lagDays`, `publishedLagDays`, `dueAt`; `sources[]` publishes `coveredBySubscription`. For `farm_lender`/`equipment_dealer`, `coveredBySubscription` is true even with **no** subscription because the base fee is already 0 (PS-01). |
| Settled and durable | pass | One balanced ledger post per paid read; no fee is posted for a waived read (`ledger = state.ledger` when `visitCostCents <= 0`). `ADVICE_SALE_PRICE_CAP_BPS` and `decisionUsable: false` keep provisional reads out of settlement. |
| Repeatable and economical | partial | Fee/lag benefits persist for exactly the inclusive 365-day term; economics not runtime-probed. |

## Trace

| Seam | Detail |
|---|---|
| Public tool / action + exact schema | `get_advice` (domain `observe`, `phase: '*'`, `readOnly: false`, closed hand-written schema at `info-advice.ts:247-271`). |
| Registration / availability predicate | `infoAdviceToolEntries` order 54; no prerequisite; `readOnly: false` despite the `get_` name because paid reads charge cash and owner time. |
| Handler | `src/farmbench/tools/registry/info-advice.ts#get_advice` :274-803. |
| Engine mutation | `advisedVisitCostCents` (:176-186) → `postLedgerEntry` + `accountBalanceCents` when cost > 0; `advisedLagDays` (:194-208) → `makePendingAdviceRequest` (market-advice.ts) with reduced lag; `chargeAdviceHours` posts owner time. |
| Scheduler / Night caller | The delayed signal is delivered by the pending-request/Night path described in `lat.md/information-programs.md#Advice and rumours`; the subscription helpers themselves have no scheduler caller. |
| Persisted state / invariants | `info.subscriptionRecords` (covered ids + lagReductionDays), `info.adviceRequestKeys` dedupe key, `info.pendingAdviceRequests` / `weatherSignalRequests`, `info.adviceReads`; `assertSubscriptions` pins lag/coverage terms. |
| Observation / alert | `get_advice` free read sources + `adviceAlerts`; `buildObservation` advice reads with expiry and confidence; `lat.md/tools.md#Observations` labels these `ADVISORY_PROJECTION_BASIS`, `settlementInput: false`. |
| Ledger / NAV settlement | Paid read: `professional_fees` debit / `cash` credit of `visitCostCents`; waived read: no posting. Only a delivered price signal can move `sell_spot`, capped by `ADVICE_SALE_PRICE_CAP_BPS`. |
| Exact source symbols | `info-subscriptions.ts#advisedVisitCostCents`, `#advisedLagDays`, `#activeSubscriptions`; `info-advice.ts#get_advice`, `#ADVICE_FRESHNESS_DAYS`; `info-network.ts#adviceObservation`, `#PUBLISHED_ADVICE_SOURCES`; `ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `market-advice.ts#makePendingAdviceRequest`, `#adviceSaleDecision`; `info-common.ts#payCash`. |
| Evidence class | source-verified. |

## Per-fee/lag matrix (source-verified arithmetic)

| Feed | Covered source | Published fee | Waived fee | Published lag | Reduced lag | Real benefit? |
|---|---|---|---|---|---|---|
| `market_news` 24,000c | `market_analyst` | 50,000c | 0c | 1 | 0 | Yes — one read already exceeds annual price |
| `weather_premium` 18,000c | `paid_weather_service` | 2,000c | 0c | 0 | 0 | Fee waiver + detailed band (`observe.ts:584`) |
| `agronomy_service` 42,000c | `crop_consultant` | 15,000c | 0c | 1 | 0 | Yes |
| `advisory_desk` 60,000c | `farm_lender` | 0c | 0c | 2 | 2 | **No waiver, no lag reduction** (PS-01) |
| `advisory_desk` 60,000c | `equipment_dealer` | 0c | 0c | 0 | 0 | **No waiver, no lag reduction** (PS-01) |

`advisedLagDays` computes `max(0, lagDays - max(reduction of covering subscriptions))` (:200-207). Only `market_news` and `agronomy_service` publish a reduction of 1; both covered sources have base lag 1 → delivered immediately. `advisory_desk` publishes 0, so `farm_lender` keeps its 2-day lag. `weather_premium` publishes 0, so `paid_weather_service` keeps lag 0. There is no path for an uncovered source to gain lag or fee relief.

## No-truth-disclosure check (source-verified)

`adviceObservation` derives `value` from engine truth plus seeded noise scaled by `1 - accuracy` and the coverage-scoped fidelity, rounds to two decimals, and computes `errorBand` from `abs(bias) + spread`, `max(1, abs(value))`, 1.5 and fidelity, rounded up into 0.25 buckets (`info-network.ts#adviceObservation` :442-458). The realized noise draw is never published; `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` prevents a tight band from recovering truth. Weather reads additionally tighten only published confidence intervals (`publishedForecast`, `info-advice.ts:186-211`). `get_advice` marks the immediate read `decisionUsable: false` and separates `truthObservedAt` from `observedAt` for snapshot-backed signals.

## Guard paths (source-verified)

- Unknown source → `UNKNOWN_ID`; invalid topic → `INVALID_TOPIC`; duplicate source/topic/day key → `DUPLICATE_ADVICE_REQUEST` (:481-487).
- `visitCostCents > 0 && cashCents < visitCostCents` → `INSUFFICIENT_FUNDS` with `publishedCostCents`; a zero-cost/waived read is allowed with negative cash.
- Owner hours over 16 → `NO_OPERATOR`; no charge.
- `signalRef` / `adviceReadId` resolution failures return their own codes without a new purchase.

## Findings

- **PS-01 (Low)** — `advisory_desk`'s advertised visit-fee waiver and lag reduction are vacuous for both covered sources; `coveredBySubscription` also misreports true for free sources. See [findings-and-fixes.md](findings-and-fixes.md#ps-01).
