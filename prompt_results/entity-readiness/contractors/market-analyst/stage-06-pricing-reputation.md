# Stage 6 — Pricing and reputation

## Stage verdict

**Partially functional.** The 50,000¢ fee is table-fixed and not caller-adjustable, the 0.60/0.10 draw shapes the report, and the no-conflict flag is honest. But buyer-reputation guidance is absent from the analyst's paid read, the fee is waivable by a prepaid subscription (state-derived, not caller), and unsupported topics silently yield cash-derived values.

## Persona question

Is the fee fixed and non-caller-adjustable? Do accuracy/bias shape the report? Is `sellsRecommendation: false` honest? Can buyer-reputation guidance override a real channel price, and can a failed request mint cash back?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source`, `topic`; `costCents`/`priceCents` caller keys are not handler inputs (`info-advice.ts:54-56`, fallback JSON) | source-verified |
| Registration / availability predicate | single phase-`*` entry `registry.ts:124`, `info-advice.ts:51` | source-verified |
| Handler | `advisedVisitCostCents` `:113-118`; cash/hours guards `:119-141`; fidelity `:176-185`; result cost fields `:258-269` | source-verified |
| Engine mutation | posting `:205-224`; no reputation mutation | source-verified |
| Scheduler / Night caller | none for advice (`tick.ts:26-43`) | source-verified |
| Persisted state + invariants | fee from `PUBLISHED_ADVICE_SOURCES` `info-network.ts:109-118`; subscription waiver `info-subscriptions.ts:32-45,165-175`; cash invariant `invariants.ts:699-700` | source-verified |
| Observation / alert | real channel price uses standing `market-sale-paths.ts:129`, `markets.ts:615`; `get_standing` `observe.ts:1127-1146` | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` `info-advice.ts:208-224`; no refund on rejection `:107-141` | source-verified |
| Exact source symbols | `advisedVisitCostCents`, `adviceQualityMultiplier`, `adviceObservation`, `reputationPriceMultiplier`, `counterpartyReputationMultipliers`, `COUNTERPARTY` | source-verified |

## Full trace

**Public tool / action and exact schema.** The fallback schema contains no fee/price override that the handler reads. `costCents` appears in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571`) but the handler ignores it and derives the price from `advisedVisitCostCents(source.id, source.costCents, ...)` (`info-advice.ts:113-118`). So a caller cannot set the fee. **Pass.**

**Registration/availability.** Unchanged.

**Handler — fee.** `visitCostCents` comes from `advisedVisitCostCents` (`info-subscriptions.ts:165-175`), which returns 0 only if an active subscription lists `market_analyst` in `coveredSourceIds`. `market_news` does exactly that (`info-subscriptions.ts:32-45`, cost 24,000¢, 365-day duration, noise 0.65). Thus the 50,000¢ is fixed in the table and not caller-adjustable, but the *effective* per-visit fee is state-derivable to zero. This is honest state-derived economics, not a caller exploit; MA-08 records it as a disclosure nuance.

**Handler — accuracy/bias.** `adviceQualityMultiplier('market_analyst')` = `adviceBiasScore(0.6,0.1) × adviceConflictDiscount` = 0.5 (`info-network.ts:331-358`), multiplied into fidelity (`info-advice.ts:176-185`); `adviceObservation` applies `bias = 0.1` and `spread = 1-0.6 = 0.4` to the noise draw (`info-network.ts:297-328`). So a low roll yields a noisier, upward-biased number. **Pass** on "accuracy/bias shape the report."

**Handler — no-conflict.** `sellsRecommendation: false` (`info-network.ts:117`) → `conflictOfInterest: false` in both the source list (`info-advice.ts:75`) and the paid result (`:268`); `adviceConflictDiscount` returns 1 (`:339-342`). The analyst recommends no product it sells. **Pass.**

**Handler — buyer-reputation guidance.** Absent. The paid result fields are `sourceId, kind, topic, costCents, publishedCostCents, ownerHours, lagDays, publishedLagDays, observedAt, expiresAt, freshnessDays, accuracy, bias, conflictOfInterest, observationFidelity, observation` (`info-advice.ts:254-271`); none is a buyer standing band or reputation score. Real standing lives in `COUNTERPARTY`/`reputationBand`/`counterpartyReputationMultipliers` (`reputation.ts:18-28,43-58,103-113`) and is exposed by `get_standing` (`observe.ts:1127-1146`), not by the analyst. Real channel prices consume `reputationPriceMultiplier` in `market-sale-paths.ts:129` and `getReputationScore` in `markets.ts:615`, so a caller cannot override a channel price with advice text. But the advertised analyst guidance has no live caller (MA-04, MA-05).

**Engine mutation and failure path.** `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `UNKNOWN_ID` all return `state` unchanged (`info-advice.ts:107-141`). No path charges the fee and drops the report; no path mints cash back. **Pass.**

**Scheduler/Night, invariants, observation, settlement.** Same as prior stages. The cash invariant `accountBalanceCents(ledger,'cash') === finance.cashCents` (`invariants.ts:699-700`) holds because the handler refreshes cash from the ledger (`info-advice.ts:232`).

## Positive and negative regression scenarios

- **Positive:** Without a subscription, `get_advice source=market_analyst` posts exactly 50,000¢ to `professional_fees`; with an active `market_news` subscription, `costCents = 0` and no posting; in both cases `observation.bias = 0.1`, `observation.accuracy = 0.6`, `conflictOfInterest = false`.
- **Negative:** Pass `costCents: 1` in tool arguments and assert the charge is still 50,000¢ (or 0 with subscription); force cash below 50,000 and assert `INSUFFICIENT_FUNDS` with unchanged cash/NAV; ask `topic='buyer_reputation'` and assert it currently returns `cashCents/100`-derived noise (the defect) — after the fix it must return a `reputationReport`-derived band or a specific `INVALID_TOPIC` rejection.

## Stage findings

MA-04 (High — buyer-reputation/basis/HTA content absent), MA-05 (Medium — standing-neutral purchase), MA-08 (Medium — uncalibrated bands and subscription fee waiver). See [findings-and-fixes.md](findings-and-fixes.md).
