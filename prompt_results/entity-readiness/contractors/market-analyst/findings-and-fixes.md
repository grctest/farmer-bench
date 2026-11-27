# Findings and fixes — market analyst

Source-first re-derivation from current `src/`. Every finding cites an exact symbol and file:line, states the effect, gives a fix at a named owner symbol, and proposes a positive and negative regression. No `bun test`, full check chain, dispatcher probe, or live provider was run; all claims are **source-verified** unless labelled otherwise. Finding IDs preserve the lineage of the advisory-signal/advice-rumour prior audits (**historical**) but their current status is re-derived here.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| MA-01 | **Critical** | Paid advice never changes a marketing decision; no persisted signal and no consumer | 2, 4, 7, 10, 12 |
| MA-02 | **High** | The 1-day lag and 3-day freshness are labels only; no delayed delivery or expiry enforcement | 3, 4, 5, 8, 12 |
| MA-03 | **High** | No per-day/topic idempotency; duplicate requests double-charge 50,000¢ | 5, 8, 10, 13 |
| MA-04 | **High** | Advertised spike/shock/basis/HTA/options/buyer-reputation content absent; unknown topics silently return `cashCents/100` | 2, 4, 6, 7 |
| MA-05 | **Medium** | Purchase is standing-neutral with no analyst-provided reputation guidance and no live caller for any claimed effect | 6, 9, 11 |
| MA-06 | **Medium** | Observation shows static published metadata (default `market_analyst`) without a purchase; no decision-enabling tool | 1, 2, 3 |
| MA-07 | **Medium** | Thin rejection taxonomy and conditional owner-hour charge; provider schema omits `sourceId`/`source_id` aliases | 1, 5, 8, 13 |
| MA-08 | **Medium** | Accuracy/bias bands uncalibrated; 50,000¢ fee waivable by a prepaid subscription (state-derived, not caller) | 6, 7, 12 |
| MA-09 | **Low** | `adviceVisits` never resets at the year boundary despite its per-crop-year label | 5, 13 |

Counts: **Critical 1 · High 3 · Medium 4 · Low 1**.

---

## MA-01 — Critical — paid advice never changes a marketing decision

- **Evidence:** `get_advice` (`src/farmbench/tools/registry/info-advice.ts:54-273`) returns only `data.observation` (`:270`) and persists only `infoNetwork.adviceVisits` (`:249`). Repo-wide searches find no `lastPriceSignal` and no sale/decision handler reading advice state. `sell_spot` settles through `spotQuoteForLot` (`src/farmbench/engine/markets.ts:585-620`) and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`), both engine-derived; `submit_forecast` states "Forecasts never change farm physics" (`src/farmbench/tools/registry/info-economy.ts:1021-1146`). The `sales.marketing.adviceSignal` slice is static metadata (`src/farmbench/engine/observe-views.ts:919-951`).
- **Effect:** accuracy 0.60, bias 0.10, the 50,000¢ fee and the 1-day lag are displayed but cannot change cash, receivables, NAV, standing or timing. The core advertised capability of this entity is cosmetic; a benchmark farmer cannot earn an advice-driven edge.
- **Fix (exact symbol):** Add a bounded `lastPriceSignal?: { sourceId, topic, value, errorBand, observedDay, expiresAt, yearIndex }` to `ExtendedSystemsState.infoNetwork` in `src/farmbench/engine/state/types.ts:226-236`, write it in the `get_advice` success path at `src/farmbench/tools/registry/info-advice.ts:226-252`, validate it in `src/farmbench/engine/state/invariants-extra.ts` (called from `assertStateInvariants`), and add a `signalRef`-aware decision at the sale gate in `src/farmbench/engine/market-sale-paths.ts#spotQuoteForLot` so the chosen signal is recorded in the ledger memo while the engine quote remains authoritative. Add an `advice_sale` opportunity through `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`.
- **Positive regression:** Buy an analyst price signal on day D, reference it in a `sell_spot` on day D+1, assert the ledger memo records the signal basis and a fixed-seed advice-led NAV exceeds the naive control.
- **Negative regression:** With no stored signal, `sell_spot` must use the engine quote and record no signal reference; a stale/unknown `signalRef` must be rejected with no inventory or cash change.

## MA-02 — High — lag and freshness are labels, not mechanics

- **Evidence:** `advisedLagDays` (`src/farmbench/engine/info-subscriptions.ts:178-188`) feeds only `stalenessMultiplier = 1 + lagDays*0.15` (`info-advice.ts:186`) and `observedAt: offsetInfoDays(current, -lagDays)` (`:263`; helper `src/farmbench/engine/info-state.ts:224`). `adviceObservation` takes no lag (`src/farmbench/engine/info-network.ts:297-328`). `ADVICE_FRESHNESS_DAYS = 3` (`info-advice.ts:41`) only labels `expiresAt`/`freshnessDays` (`:97-98,264-265`). No `CANONICAL_SYSTEM_ORDER` advice system (`src/farmbench/engine/tick.ts:26-43`), no pending state in `infoNetwork` (`state/types.ts:226-236`), and `infoNotExpired` (`info-state.ts:213`) has no advice caller.
- **Effect:** a 1-day-lagged analyst read prices a sale on day one using current truth at the cost of a wider band; requesting before a spike or after a shock clears is indistinguishable. A stale report cannot be treated as stale because none is stored.
- **Fix (exact symbol):** Stage paid reads as pending artifacts in `src/farmbench/engine/state/types.ts#InfoEconomyExtension` with `dueDay = addInfoDays(current, lagDays)` from `advisedLagDays`; resolve them in a new Night pass wired into `src/farmbench/engine/systems.ts#createStandardSystems` and `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`), delivering through `src/farmbench/engine/observe.ts#buildObservation` notices; gate consumption with `src/farmbench/engine/info-state.ts#infoNotExpired` and return `STALE_ADVICE` from `get_advice` consumers.
- **Positive regression:** Request on day D; assert no observation until D+1, correct due-day truth on D+1, consumption allowed through D+3, rejected on D+4.
- **Negative regression:** A same-day request cannot bypass the due day by passing a `claimDay`/`observedAt` argument; a stale artifact returns `STALE_ADVICE` with no refund and no sale change.

## MA-03 — High — duplicate requests double-charge the fee

- **Evidence:** `get_advice` charges on every call (`info-advice.ts:119-128,205-224,249`) with no handler-level dedupe. Dispatcher idempotency keys include `roundsUsed`/`day`/`yearIndex`/`callId` and are cleared at `end_phase` (`src/farmbench/runner/dispatcher.ts:774-793,1480,1506`), so only same-round identical calls dedupe.
- **Effect:** two analyst reads in different rounds, phases or days each debit 50,000¢ and increment `professional_fees`; no `DUPLICATE_ADVICE_REQUEST` rejection exists. Materially exploitable cash drain without corresponding value.
- **Fix (exact symbol):** Add `adviceRequestKeys?: readonly string[]` keyed by `${yearIndex}:${day}:${sourceId}:${topic}` to `infoNetwork` (`state/types.ts:226-236`); short-circuit before the ledger call at `info-advice.ts:113` and return the cached observation (or `DUPLICATE_ADVICE_REQUEST`); fold the key into `src/farmbench/runner/dispatcher.ts#idempotencyKey` inputs; validate uniqueness in `assertStateInvariants`.
- **Positive regression:** Two same-day `get_advice source=market_analyst topic=price` calls produce one posting, one visit increment, and 0.25 owner-hours total.
- **Negative regression:** A different day or topic legitimately charges again; a duplicate after `end_phase` still dedupes; an `INSUFFICIENT_FUNDS` retry never posts.

## MA-04 — High — advertised content absent; unknown topics silently mislabeled

- **Evidence:** topic branch only handles `'price'`/`'yield'`, else `state.finance.cashCents / 100` (`info-advice.ts:142-154`). `AdviceObservation` carries only value/errorBand/accuracy/bias/conflict (`info-network.ts:274-287`). No HTA/basis/options advice tool; real spikes/shocks/bands live in `market-rhythm.ts:17,60,83`, `supply-shocks.ts:109,330`, `calibrated-finance.ts:37,53` with no link to advice. Buyer reputation is exposed by `get_standing` (`observe.ts:1127-1146`), not by the analyst.
- **Effect:** `topic='basis'`/`'hta'`/`'options'`/`'supply_shock'`/`'buyer_reputation'` returns a meaningless cash-derived scalar labelled with 0.60/0.10 accuracy — materially misleading and an advertised capability that is dead.
- **Fix (exact symbol):** In `get_advice` at `info-advice.ts:142-154`, replace the silent `else` with a `INVALID_TOPIC` rejection listing supported topics, and either implement grounded topics from `src/farmbench/engine/market-rhythm.ts#reportStepBps`, `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`, and `src/farmbench/engine/reputation.ts#reputationReport`, or explicitly narrow the advertised description at `info-advice.ts:52-53`.
- **Positive regression:** `topic='basis'` returns a basis band derived from state with a named subject, not `cashCents/100`; `topic='buyer_reputation'` returns a `reputationReport`-grounded band.
- **Negative regression:** Unsupported topics return `INVALID_TOPIC` with no fee charge; no field in the result can be traced to `finance.cashCents` when a market topic is requested.

## MA-05 — Medium — standing-neutral purchase, no analyst reputation guidance

- **Evidence:** no `adjustReputation`/`recordSaleReputation` call in `info-advice.ts:54-273`; `COUNTERPARTY` has no analyst key (`reputation.ts:18-28`); `counterpartyKind` is `supplier|buyer|landlord|labour` (`advanced-systems-state.ts:70`, set at `negotiation.ts:224`). Real standing bands feed prices (`market-sale-paths.ts:129`, `markets.ts:615`).
- **Effect:** buying advice moves no standing, which must be flagged explicitly; any claimed buyer-reputation effect has no live caller.
- **Fix (exact symbol):** Document standing-neutrality in the `get_advice` description (`info-advice.ts:52-53`), and, if reputation guidance is intended, source it from `src/farmbench/engine/reputation.ts#reputationReport` in the paid result (`info-advice.ts:254-271`) without mutating standing on a read.
- **Positive regression:** `reputationReport(state)` is bit-identical before/after a paid read; a real sale still moves elevator standing.
- **Negative regression:** No `adjustReputation` call is reachable from `get_advice`; no `analyst` counterparty kind is invented.

## MA-06 — Medium — observable advice signal is static metadata, not a consumed read

- **Evidence:** `sales.marketing.adviceSignal` (`src/farmbench/engine/observe-views.ts:919-951`) is built from `PUBLISHED_ADVICE_SOURCES`/subscription ids and defaults to `adviceSource('market_analyst')` (`:927-928`); it never reads `adviceVisits` or an observation, exists only when a plan/forecast exists (`:919-924`), and its `enablingTool` is `get_marketing_plan` (`:951`). `buildObservation` attaches it via `salesView` (`observe.ts:1746`).
- **Effect:** an agent is shown the analyst's accuracy/bias with zero purchases and no tool that acts on advice.
- **Fix (exact symbol):** Derive `adviceSignal` from the persisted `lastPriceSignal` (MA-01) in `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, emit `null` when absent, add `observedDay`/`expiresAt`, and set `enablingTool` to the decision tool (e.g. `sell_spot`).
- **Positive regression:** After a paid read, observation shows the actual value/band/dates and a sale enabling tool; before purchase, `adviceSignal` is `null`.
- **Negative regression:** Changing published accuracy in the table does not change an observed value without a purchase; the slice does not appear for a plan-only farm with no advice.

## MA-07 — Medium — thin rejection taxonomy, conditional hours, alias drift

- **Evidence:** codes are `UNKNOWN_ID`/`INSUFFICIENT_FUNDS`/`NO_OPERATOR` (`info-advice.ts:103-141`); phase `*` precludes `WRONG_PHASE`; no stale/duplicate codes. Owner-hour check uses `?? 0` (`:129-131`) and the write is conditional on `wellbeing` being defined (`:236-244`), so a legacy state skips the 0.25 h charge. Provider schema admits `source`/`topic` but not `sourceId`/`source_id` which the handler reads (`:56`; `input-schema-fallbacks.json` `tools.get_advice`).
- **Effect:** advertised wrong-phase/stale/duplicate guards are absent; potential under-charge of owner time; minor native-caller schema drift.
- **Fix (exact symbol):** Add `STALE_ADVICE`, `DUPLICATE_ADVICE_REQUEST`, and a phase-specific guard in `get_advice` (`info-advice.ts:54-141`); replace the conditional wellbeing write with `src/farmbench/tools/registry/info-common.ts#chargeInfoHours`; regenerate `tools.get_advice` keys in `src/farmbench/tools/input-schema-fallbacks.json` to include `sourceId`/`source_id`.
- **Positive regression:** A legacy state without `wellbeing` still increments worked hours by exactly 0.25 and triggers `NO_OPERATOR` at the 16 h limit.
- **Negative regression:** Stale and duplicate attempts return specific `rejected` codes with no posting; native tool schemas and dispatch validation accept all three source spellings.

## MA-08 — Medium — uncalibrated bands and fee-waiver disclosure

- **Evidence:** source table marks accuracy/bias "provisional and unverified" (`info-network.ts:41-46`); no info/advice domain in `src/farmbench/validity/calibration.ts` calibration bands (`:216-239` region). `market_news` subscription covers `market_analyst`, waives the visit fee and applies a 0.65 noise multiplier (`info-subscriptions.ts:32-45`, `165-175`).
- **Effect:** "weigh 0.60/0.10" cannot be validated as skill; the advertised fixed 50,000¢ fee has a state-derived waiver path that the tool description does not mention.
- **Fix (exact symbol):** Add per-source accuracy/bias bands and a cross-seed metamorphic check in `src/farmbench/validity/calibration.ts`; update the `get_advice` description (`info-advice.ts:52-53`) and paid result (`info-advice.ts:258-259`) to disclose the subscription waiver explicitly.
- **Positive regression:** Calibration gate passes with analyst bands and a bounded directional-accuracy relation across fixed seeds.
- **Negative regression:** Direct call without `market_news` charges exactly 50,000¢ and `costCents === publishedCostCents`; with the subscription, `costCents === 0` and no posting, with `publishedCostCents` still 50,000.

## MA-09 — Low — adviceVisits never resets per crop year

- **Evidence:** `adviceVisits` is labelled "Advice visits purchased this crop year" (`src/farmbench/engine/state/types.ts:230-231`) but is only incremented (`info-advice.ts:249`) and never reset; its only reader is a descriptive count (`info-economy.ts:136`).
- **Effect:** the readout drifts across the year boundary; no gate depends on it, so the impact is localized.
- **Fix (exact symbol):** Reset `adviceVisits` in the year-boundaryNight pass in `src/farmbench/engine/finance/` or the clock rollover in `src/farmbench/engine/facade.ts#endPhase`, with `lastAdviceYearIndex` on the `infoNetwork` seam (`state/types.ts:226-236`).
- **Positive regression:** On day 1 of year 2, `adviceVisits` is 0 before any purchase and 1 after one purchase.
- **Negative regression:** A same-year second purchase increments to 2 regardless of phase; the counter never goes negative or non-integer.

## Recommended fix order

1. **MA-01** — without a persisted signal and decision bridge, no other mechanic can have economic consequence.
2. **MA-02, MA-03** — make lag/freshness real and stop double-charging; these are the two advertised mechanics an agent can directly exploit or mis-time.
3. **MA-04** — either implement grounded content or reject unsupported topics; stop the cash-derived mislabel.
4. **MA-06, MA-05** — make observation honest and decide/document the standing posture.
5. **MA-07, MA-08, MA-09** — guard/schema/hardening and disclosure.

## Historical lineage (not current status)

`agent-sales-readiness-v2/advice-rumour-price-signal-farmer/findings-and-fixes.md` F-01/F-03/F-04/F-05/F-06 and `agent-readiness-v6/price-forecast-marketer-farmer/stage-2-information.md` are the lineage for MA-01/02/06/05/08. They are **historical**; every current claim above is **source-verified** from the cited files. No runtime probe reproduces them here.
