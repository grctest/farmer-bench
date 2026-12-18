# Stage 4 — Timeliness

**Question:** do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag (and fee)?

## Documented contract

`lat.md/information-programs.md#Sensors and subscriptions`: "`advisedVisitCostCents` waives a covered source's fee, `advisedLagDays` takes the largest covered lag reduction"; subscriptions are prepaid 365-day services. `lat.md/information-programs.md#Information dating`: all artifacts share the inclusive 365-day `infoNotExpired` predicate.

## Traced live chain

- `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` (lines 194–208) filters active subscriptions by `coveredSourceIds.includes(sourceId)`, takes the **maximum** `lagReductionDays` (documented as "largest covered lag reduction"), and returns `max(0, lagDays - reduction)`.
- `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (lines 176–186) returns 0 when any active subscription covers `sourceId`, else the published fee.
- Both are called only from `src/farmbench/tools/registry/info-advice.ts#get_advice`:
  - `advisedVisitCostCents` at line 446 → `visitCostCents`; feeds the `INSUFFICIENT_FUNDS` gate (488), the ledger posting (628–647), and the reported `costCents` / `subscriptionWaiver` (736–738).
  - `advisedLagDays` at line 539 → `lagDays`; feeds `stalenessMultiplier = 1 + lagDays*0.15` (580) and `makePendingAdviceRequest({ lagDays })` (649–679), which sets `dueAt = addInfoDays(current, lagDays)` (`src/farmbench/engine/market-advice.ts#makePendingAdviceRequest`, line 328).
- Concrete effects at `--seed 1` source values: `market_analyst` published `lagDays=1` (`info-network.ts` line 118), covered by `market_news` (`lagReductionDays=1`) → effective lag **0**, signal due the same day; `crop_consultant` `lagDays=1`, covered by `agronomy_service` (`lagReductionDays=1`) → **0**. `paid_weather_service` `lagDays=0` and weather_premium `lagReductionDays=0` → unchanged (fidelity + fee waiver only). `farm_lender` `lagDays=2`, advisory_desk `lagReductionDays=0` → unchanged.
- Fee waiver is real: `market_analyst` 50,000¢ → 0 under `market_news`; `crop_consultant` 15,000¢ → 0 under `agronomy_service`; `paid_weather_service` 2,000¢ → 0 under `weather_premium`. `advisory_desk` covers only `farm_lender` and `equipment_dealer`, whose published fees are already 0 (info-network.ts lines 93–111), so its waiver is vacuous (see F5).
- Delivery is live: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts#advanceAdviceNight`, lines 355–479) resolves requests whose `dueAt <= current` and stores decision-usable `deliveredSignals`. It is invoked on every Night by `src/farmbench/engine/finance-system.ts` line 185, inside the canonical night subsystem chain.

## What works

Lag reduction changes the actual delivery date (`dueAt`) of a staged, decision-usable signal and the staleness term of its noise; the covered-source fee waiver changes the amount actually posted to the ledger. Both are derived from persisted subscription records and the closed catalog, never caller-supplied.

## What is broken / missing

- **F2 (LOW):** lag reduction is invisible on the main orientation surface: `observe.ts#buildObservation.availableSubscriptions` (lines 4145–4152) and `info-value.ts#pricing.subscriptions` (180–186) omit `lagReductionDays`; the `subscribe` tool description (info-economy.ts lines 473–474) says only "reduce observation noise, may waive covered advice visit fees, and cost cash plus setup time" — it never mentions lag. Only `get_subscriptions` exposes the full catalog (info-economy.ts line 603). The mechanic is live but under-advertised to the agent.
- **F5 (INFO):** `advisory_desk`'s documented fee waiver has no economic effect because both of its covered sources already cost 0; its value is fidelity only.
- Prior "lag reductions do not stack" concern is **not** a defect: the doc explicitly says "largest covered lag reduction" and the code implements the maximum. See "Resolved since prior audit" in findings-and-fixes.md.

## How to fix

Add `lagReductionDays` and state-derived `waivedVisitCostCents` to the observation/pricing surfaces and to the `subscribe` tool description. If tier differentiation matters, either give `advisory_desk` a covered source with a nonzero fee or reword its description to "fidelity bundle" rather than implying a fee waiver.
