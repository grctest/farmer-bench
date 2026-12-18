# Findings and fixes

Severity-ranked. All findings are **source-verified** with a `file/symbol` pair plus its live caller chain. Per operator instruction no tests and no fixed-seed `--seed 1` dispatcher probe were run; runtime behavior was not re-probed, so every verdict rests on static file/symbol evidence.

## Severity counts

- MEDIUM: 1 (F1)
- LOW: 3 (F2, F3, F4)
- INFO: 1 (F5)

---

## F1 — MEDIUM: weather-topic paid advice from any source except `paid_weather_service` never stages a decision-usable signal

- **File/symbol:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`get_advice` `invoke`), specifically the `weatherPending` guard `weather !== null && source.id === 'paid_weather_service'` (lines ~666–680) and `staged = pending ?? weatherPending` (~681).
- **Live caller chain:** agent `get_advice(topic ∈ {weather,heat,cold,storm,frost}, sourceId=...)` → topic accepted for every source (lines 345–361, 436–446) → `weather = weatherAdviceGround(...)` non-null (~513–515) → `pending === null` (weather topic is not a market topic, ~648–665) → `weatherPending` created only for `paid_weather_service` → for `market_analyst` (50,000¢) / `herd_veterinarian` (25,000¢) / etc. `staged === null` → response has `decisionUsable: false` and no `signalRef`/`dueAt` (~744, 748–762). Consumer side: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` resolves `signalRef` via `adviceSaleDecision` (lines 991–995) and only a stored delivered signal can pass; `src/farmbench/engine/market-advice.ts#advanceAdviceNight` (355–479, invoked nightly by `finance-system.ts` line 185) only delivers staged requests. So the paid read's changed `value` can never reach a decision.
- **Why it matters:** the tool description promises "paid weather reads stage a decision-usable storm/heat/frost signal consumed by the work-order gate," and charges full source fees for weather topics from any source. An agent that subscribes to `weather_premium` and then buys `storm` from a non-weather source pays for a permanently advisory read — a dead end under this lens.
- **Fix:** in `info-advice.ts#get_advice`, either (a) reject weather topics for sources other than `paid_weather_service` before any charge with `INVALID_TOPIC` + `enablingTool: 'get_advice'` / the covered source id, or (b) build `weatherPending` for **every** source supporting a weather topic, passing that source's `lagDays`, `visitCostCents` and `fidelityMultiplier` so `adviceSubscriptionMultiplier`-tightened noise rides through to the delivered signal. Option (b) preserves the documented promise.

## F2 — LOW: paid-for lag reduction and fee waiver are absent from the primary orientation surface and the `subscribe` description

- **File/symbol pairs:**
  - `src/farmbench/engine/observe.ts#buildObservation` — `availableSubscriptions` (lines ~4145–4152) publishes `id`, `costCents`, `noiseMultiplier`, `durationDays`, `coveredSourceIds`, `enablingTool` but **not `lagReductionDays`**; the interface at lines 2888–2893 confirms the field set.
  - `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` — `pricing.subscriptions` (lines 180–186) publishes `costCents`, `ownerHours`, `durationDays`, `enablingTool`, no `lagReductionDays`.
  - `src/farmbench/tools/registry/info-economy.ts#subscribe` tool description (lines 473–474) mentions noise and fee waiver but not lag/timeliness.
  - Contrast: `src/farmbench/tools/registry/info-economy.ts#get_subscriptions` publishes the full `SUBSCRIPTION_CATALOG` (line 603), which does include `lagReductionDays`.
- **Live caller chain:** `buildObservation` → observation slice → provider prompt (`src/farmbench/providers/prompt.ts#buildDayPrompt`, 200-name slice + observation) → agent decision. The timeliness value exists in engine (`advisedLagDays` → `dueAt`) but is not on this surface.
- **Why it matters:** an agent optimizing specifically for timeliness cannot discover from the primary view that `market_news`/`agronomy_service` cut a source's lag by one day; it must call a secondary tool. `lat.md/information-programs.md#Sensors and subscriptions` makes timeliness a first-class promise.
- **Fix:** add `lagReductionDays` and a state-derived `waivedVisitCostCents` to `buildObservation.availableSubscriptions` and `get_info_value.pricing.subscriptions`, and add a lag sentence to the `subscribe` tool description. Keep values sourced from `SUBSCRIPTION_CATALOG`, never from caller args.

## F3 — LOW: 365-day subscription prepaid is expensed immediately instead of carried as `prepaid_expenses`

- **File/symbol pair:** `src/farmbench/tools/registry/info-economy.ts#subscribe` → `payCash(state, offer.costCents, ...)` (lines 554–558) → `src/farmbench/tools/registry/info-common.ts#payCash` default `accountId = 'professional_fees'` (lines 55–82).
- **Live caller chain:** `subscribe` → `payCash` → `postLedgerEntry(professional_fees debit, cash credit)` → `finance.cashCents = accountBalanceCents(ledger,'cash')` → scoring `src/farmbench/engine/scoring.ts#computeNav` (prepaid assets are counted at line 813). `prepaid_expenses` exists as an asset (`src/farmbench/engine/ledger.ts` line 69) and is used by other prepaids (`input-market.ts`, `machinery-system.ts`, `supply-shocks.ts`), but not here. `createActiveSubscription` (`info-subscriptions.ts` 103–124) records a 365-day inclusive term.
- **Why it matters:** `lat.md/information-programs.md#Sensors and subscriptions` says "Subscriptions are prepaid for 365 days." Expensing on day 1 understates mid-year NAV and front-loads the cost, so the season's evidence does not reflect the unconsumed service value.
- **Fix:** post the purchase debit to `prepaid_expenses`; add a nightly amortization in `src/farmbench/engine/finance-system.ts` keyed by `subscriptionRecords` (inclusive `expiresYearIndex`/`expiresDay`, prorated across `durationDays`) crediting `prepaid_expenses` and debiting `professional_fees`, guarded once per subscription id. Or document the immediate-expense simplification in `information-programs.md`.

## F4 — LOW: observation `noiseMultiplier` is a portfolio aggregate, not the per-read fidelity

- **File/symbol pair:** `src/farmbench/engine/observe.ts#buildObservation` line ~4138 calls `subscriptionNoiseMultiplier(records, current)` with no `kinds` filter (multiplies all active subscriptions → floor 0.15), placing it beside `adviceReads` precision fields; the per-read authority is `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier` / `#scoutingSubscriptionMultiplier` (coverage-scoped).
- **Live caller chain:** `buildObservation` → provider prompt → agent compares `infoView.noiseMultiplier` with a read's `observationFidelity`. With all four subscriptions the aggregate reads 0.15 while an uncovered source's read gets 1.0.
- **Why it matters:** the agent may over-value or mis-price a read. Mitigation already present: the docs explicitly call it "combined noise multiplier" and the slice is `ADVISORY_PROJECTION_BASIS` with `settlementInput: false`, and `get_subscriptions` publishes per-source multipliers. So this is a naming/disclosure nit, not a physics error.
- **Fix:** rename `infoView.noiseMultiplier` to `portfolioNoiseMultiplier` and publish per-source multipliers under distinct keys (mirroring `get_subscriptions#sourceNoiseMultipliers`); keep the advisory basis label.

## F5 — INFO: `advisory_desk` fee-waiver benefit is vacuous

- **File/symbol pairs:** `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` `advisory_desk` covers `['farm_lender','equipment_dealer']` (lines 73–84) → `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` returns 0 for covered sources (176–186) → `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` shows both covered sources already have `costCents: 0` (lines 93–111).
- **Live caller chain:** `get_advice` → `advisedVisitCostCents` → `subscriptionWaiver: true` / no ledger entry, but the waived amount is 0.
- **Why it matters:** the catalog description advertises a benefit that transfers no cash; the tier's real value is fidelity (0.55) and conflict disclosure.
- **Fix:** reword the description to a fidelity bundle, or give the tier a covered source with a nonzero published fee.

## Suspected seam verdict

The suspected cosmetic seam (metadata improves but no reading changes) is **NOT confirmed**. Verified live chains:
- `subscriptionNoiseMultiplier` / `scoutingSubscriptionMultiplier` → `createScoutingRecord` / `noiseFor` → real scouting values; `adviceSubscriptionMultiplier` → `fidelityMultiplier` → `noise` → `adviceObservation.value` → persisted `adviceReads` and delivered `deliveredSignals`.
- `advisedLagDays` → `makePendingAdviceRequest.dueAt` → `advanceAdviceNight` (nightly) → earlier decision-usable signal.
- `advisedVisitCostCents` → `postLedgerEntry` (professional_fees / cash) → recomputed `cashCents`; covered source posts nothing.
- Decision consumers: `adviceSalePriceMultiplier` (bounded sell price), `createOperationWorkOrder` storm/heat gate, `sprayThresholdBlock`, basis/HTA contract rails.

## Resolved since prior audit

The prior report in this folder was read as a historical lead only; current source was used for every verdict.

- **Prior F1 (weather signal staging) — STILL OPEN.** Current `info-advice.ts` still stages `weatherPending` only for `paid_weather_service` (lines ~666–680). Reissued as F1 above.
- **Prior F2 (prepaid accounting) — STILL OPEN.** Current `subscribe` still uses `payCash` default `professional_fees`. Reissued as F3 above.
- **Prior F3 (observation multiplier naming) — PARTIALLY DISCLOSED, still worth fixing.** `information-programs.md` and `buildObservation` now explicitly call it a "combined" advisory-projection multiplier with `settlementInput: false`, which removes the hidden-authority concern; the misleading name remains. Reissued as F4 above.
- **Prior F4 (lag reductions do not stack) — RESOLVED / VOID.** `lat.md/information-programs.md#Sensors and subscriptions` already states `advisedLagDays` "takes the largest covered lag reduction," and current `info-subscriptions.ts#advisedLagDays` implements exactly the maximum of covering subscriptions' `lagReductionDays` (lines 194–208). No defect; no fix needed. The prior suggestion to "say so in the catalog description" is already satisfied at the doc level.
- **Prior "suspected seam" verdict — CONFIRMED UNCHANGED** (not cosmetic), with F1 as the sole live dead-end adjacent to the seam.

## Fix priority

1. F1 (MEDIUM) — restore a decision path for weather-topic paid reads.
2. F2 (LOW) — expose lag/waiver on the orientation and subscribe surfaces.
3. F3 (LOW) — prepaid asset accounting for 365-day terms.
4. F4 (LOW) — rename/scope the observation multiplier.
5. F5 (INFO) — reword `advisory_desk` benefit.
