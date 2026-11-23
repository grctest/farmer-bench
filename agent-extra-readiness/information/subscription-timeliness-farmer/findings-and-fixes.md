# Findings and fixes — subscription fidelity and timeliness

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored under [evidence/](evidence/).

**Bottom line:** the suspected "metadata-only" seam is *not* present at the reading layer — the subscribed value genuinely moves and the fee genuinely debits. The defects are that the paid-for effect leaks to sources it never covered, never reaches a decision or settlement, and is undiscoverable from the default observation.

---

## F1 — High: `advisedLagDays` applies lag reduction globally, granting uncovered sources paid timeliness

**File/symbol:** `src/farmbench/engine/info-subscriptions.ts#advisedLagDays:178-188` — lines 183–186 reduce `Math.max(maximum, subscription.lagReductionDays)` over *all* active subscriptions; the signature has no `sourceId`, unlike `#advisedVisitCostCents:165-175` which scopes by `coveredSourceIds`.

**Live-caller chain:** `src/farmbench/tools/registry/info-advice.ts#get_advice:146-150` → `advisedLagDays` → `stalenessMultiplier = 1 + lagDays * 0.15` (`:166`), `observedAt: offsetInfoDays(current, -lagDays)` (`:245`), `data.lagDays` (`:243`). No other production caller.

**`--seed 1` probe:** `subscribe weather_premium` (catalog `coveredSourceIds: ['paid_weather_service']`, whose `lagDays` is 0) then `get_advice market_analyst` (lag 1, `costCents 50000`, **not covered**) → `lagDays 1 → 0` while `costCents` stayed `50000` and `observationFidelity` stayed `1`. Only `agronomy_service` has a `lagReductionDays` that aligns with a covered lag-bearing source (`crop_consultant`); `market_news` has 0 on a lag-1 source and `weather_premium` has 1 on a lag-0 source.

**Impact:** a subscription's timeliness benefit is not a property of what was bought. The agent can buy the cheapest weather tier and receive fresher *market* advice without paying for analyst coverage — the opposite of "subscriptions buy real, paid-for timeliness".

**Fix:** (1) change the signature to `advisedLagDays(lagDays, subscriptions, current, sourceId)` and filter active subscriptions to `subscription.coveredSourceIds.includes(sourceId)` before taking the max reduction; (2) pass `source.id` at `info-advice.ts:146-150`; (3) rebalance `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32-85`) so `lagReductionDays > 0` sits on a subscription whose covered source actually has `lagDays > 0`; (4) add a regression test that a weather subscription does not reduce a market-analyst lag.

---

## F2 — High: the tighter/fresher reading never changes a work order or settled outcome

**File/symbol:** `src/farmbench/tools/registry/info-advice.ts#get_advice:184-251` — the observation is returned in `data.observation` (`:250`) but the only state mutation tied to the read is `adviceVisits += 1` (`:231`). There is no `adviceReads` seam and no consumer of `adviceObservation.value` anywhere in `src/`. Companion path: `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:68-80` stores `pressure`/`uncertainty` from the subscribed scouting read, but the only engine consumers of `field.scoutingHistory` are presence-based.

**Live-caller chain:** scouting storage `info-economy.ts#scout_field_visit:591-617` → `toScoutingObservationState:68-80` → `field.scoutingHistory`; consumers are `src/farmbench/engine/crop-operations.ts:560-565` → `application-constraints.ts#hasRecentScouting:1186-1199` (boolean) and `#scoutingEfficacyFactor:1202-1204` (boolean) — neither reads `pressure`. `field-work.ts#scout_field:543-622` tightens only the agent-facing `observed` values with `scoutingSubscriptionMultiplier`; the `scoutingEntry.treatment` read by `field-work.ts#sprayThresholdBlock:94-122` is built from hidden `components`/`epidemiology`, not the subscribed observation. Validation reads `pressure` only at `invariants-sensing-marketing-water.ts:117-124`.

**`--seed 1` probe:** before vs after `get_advice crop_consultant`, `JSON.stringify(state.fields)` and the scheduling/work-order collection were byte-identical (`fieldsUnchangedByAdvice: true`, `workOrdersUnchangedByAdvice: true`), while `adviceVisits` became 1. Scouting stored `pressure 0.2825`, `uncertainty 0.1625` — values that no decision reads.

**Impact:** an agent that ignores the returned number and relies on the benchmark's automated decisions gets *nothing* from the paid fidelity/timeliness beyond a waived visit fee. This is the cosmetic seam the prompt asks to detect, one layer below the (real) reading change.

**Fix:** (1) persist a bounded `adviceReads` seam in `get_advice` (value, error band, observed day, source id) and wire one decision consumer to it — e.g. `src/farmbench/engine/pests.ts#pestTreatmentDecision` or an advice-driven `spray`/`set_automation` threshold; (2) derive `field-work.ts#scout_field:599-622` `pressure` and `.treatment` from the subscribed `observed` values so `sprayThresholdBlock:94-122` can flip on a paid-for read; (3) make `application-constraints.ts#scoutingEfficacyFactor:1202-1204` consume stored `pressure`/`uncertainty`, not just presence; (4) add a seed-1 regression asserting subscribed and unsubscribed runs make different work-order/settlement lines.

---

## F3 — Medium: `adviceSubscriptionMultiplier` default branch grants fidelity to uncovered sources

**File/symbol:** `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier:209-232` — the final `else` at line 231 returns `subscriptionNoiseMultiplier(subscriptions, current, ['advisory'])` for any unmatched source kind. The vignettes at 214–229 key off *kind* strings (`weather_service`, `analyst`, `dealer`, `agronomist`, …) and never consult `coveredSourceIds`.

**Live-caller chain:** `src/farmbench/tools/registry/info-advice.ts#get_advice:157-161` → `adviceSubscriptionMultiplier(info.subscriptionRecords, source.kind, current)` → `fidelityMultiplier:162-165` → `noise:167-183`. `AdviceSourceKind` includes `veterinarian` and `lender` (`src/farmbench/engine/info-network.ts:12-20`), neither matched by the explicit branches.

**`--seed 1` probe:** `subscribe advisory_desk` (covers only `farm_lender`, `equipment_dealer`) then `get_advice herd_veterinarian` → `observationFidelity 1 → 0.55`, `observation.error 24.83 → 21.93`, while `costCents` stayed `25000` (no waiver). The agent paid full price for a "better" reading that no purchased service covers.

**Impact:** source-kind fidelity is a third scoping seam (alongside F1's lag) where a subscription's benefit leaks past its published `coveredSourceIds`. It also means the catalog's `coveredSourceIds` is not the real contract for fidelity.

**Fix:** pass `source.id` into `adviceSubscriptionMultiplier` and gate each branch on `activeSubscriptions(...).some(s => s.coveredSourceIds.includes(sourceId))`; return `1` when none covers it; add a regression test that an uncovered veterinarian read has `observationFidelity === 1` after an advisory subscription.

---

## F4 — Medium: the default observation never surfaces subscriptions or the enabling tool

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` — 30-key view with no info/subscription field; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` publishes 8 opportunities, none for `subscribe`/`get_advice`/`scout_field_visit`. Contrast `src/farmbench/tools/registry/observe.ts#get_info_network:1200-1215` and `info-economy.ts#get_subscriptions:489-518`, which do publish the data but require the agent to know the names.

**Live-caller chain:** `get_observation` (`observe.ts:251`) → `buildObservation` → provider prompts (`lat.md/tools.md#Observations`, lines 19–25); opportunities flow through `visibleProfitOpportunities` into the same observation.

**`--seed 1` probe:** `observationMentionsSubscription: false`, `observationMentionsSubscribeTool: false`; `orientation.opportunities` = poultry / crop / livestock_processing / herd / health / bootstrap_herd / soil_test / precision. The six info tools are registered (stage 2) but discoverable only by scanning 403 tool names.

**Impact:** a fresh profit-seeking agent cannot tell from its primary read that a paid fidelity/timeliness upgrade exists, so it never tries the mechanic the benchmark claims to test.

**Fix:** (1) add a compact `info` view to `buildObservation:667` with active subscription ids, `noiseMultiplier`, `lagReductionDays`, `coveredSourceIds`, and `availableSubscriptions`; (2) add an `{ id:'information', tool:'subscribe', label, requires:'cash and setup owner hours' }` opportunity via `visibleProfitOpportunities`; (3) reference `get_info_network`/`get_subscriptions` from that view. The provider schema already accepts `subscriptionId` through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376-380`, so no schema change is needed to call the tool (its 333-key over-breadth is cosmetic).

---

## F5 — Low: published source-quality/conflict fidelity helpers have no live caller

**File/symbol:** `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:339-347`, whose docstring says it is "folded … by callers"; its inputs `#adviceBiasScore:320-325` and `#adviceConflictDiscount:328-331`.

**Live-caller chain:** none in production. The three functions reference only each other (341–342) and are re-exported by `src/farmbench/public/engine.ts:276-277` and `src/farmbench/public/engine-misc.ts:82-83`. `get_advice` uses `source.accuracy` and `source.bias` through `adviceObservation:290-317` but never the conflict discount, so a `sellsRecommendation` source (e.g. `crop_consultant`) does not get a wider error band as the helper intends.

**Probe method:** static caller search (grep) across `src/` — the only matches are the definitions, their mutual calls, and the two public barrels. No dispatcher behavior depends on them.

**Impact:** a documented fidelity dimension (conflict of interest) is published API but inert; agents cannot use it and the benchmark does not apply it.

**Fix:** fold `adviceQualityMultiplier(source.id)` into `info-advice.ts#get_advice:162-165` (`fidelityMultiplier = clamp(sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source.id))`), or delete the three helpers and their barrel exports and update `lat.md/information-programs.md#Advice and rumours`.

---

## F6 — Low: lag is modeled as noise width plus a clamped date, not deferred delivery

**File/symbol:** `src/farmbench/engine/info-subscriptions.ts#advisedLagDays:178-188` output is consumed only at `src/farmbench/tools/registry/info-advice.ts#get_advice:166` (`stalenessMultiplier = 1 + lagDays * 0.15`), `:245` (`observedAt: offsetInfoDays(current, -lagDays)`) and `:243` (`data.lagDays`). Truth is always current: `marketPrice(market, ...)` at `:133-135` and current field quality at `:137-142`.

**Live-caller chain:** `get_advice:146-150` → `advisedLagDays` → the three sites above; no pending-delivery queue, no historical snapshot lookup by `observedAt`.

**`--seed 1` probe:** before/after a `1 → 0` lag reduction on `crop_consultant`, `observedAt` remained `{yearIndex:0, day:1}` in both reads (backward offset clamps at day 1), while the only value change came from the narrower `stalenessMultiplier`/`fidelityMultiplier` band.

**Impact:** "timeliness" is a smaller error band, not a value received sooner. An agent cannot distinguish "fresher information" from "tighter noise" in the delivered data, and at year start the date field does not move at all.

**Fix:** either (a) implement a pending-advice seam that records the request day and resolves the observation `lagDays` later against that day's truth (real delivery latency), or (b) rename `data.lagDays`/`observedAt` to `stalenessDiscountDays`/`effectiveTruthDay` using absolute-day arithmetic (`src/farmbench/core/calendar.ts#absoluteRunDay`) and document that lag is an accuracy discount, not a delivery delay.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `advisedLagDays` uses max reduction across all subs; weather sub makes uncovered market advice fresher (lag 1→0) |
| F2 | High | Subscribed reading changes value but no work order / settled outcome consumes it — purchase is decision-cosmetic |
| F3 | Medium | `adviceSubscriptionMultiplier` default grants advisory fidelity to uncovered sources (veterinarian 1→0.55) |
| F4 | Medium | `buildObservation` and opportunities never surface subscriptions or the `subscribe` enabling tool |
| F5 | Low | `adviceQualityMultiplier`/`adviceBiasScore`/`adviceConflictDiscount` published but have no production caller |
| F6 | Low | Lag reduces a noise band and a clamped date only; no deferred delivery of an older value |

## What works (to avoid overstating the findings)

- `subscribe` is registered once, routed by the dispatcher, callably exposed with `subscriptionId` in its provider schema, and debits real cash via `payCash`/`postLedgerEntry` (stage 2 and 6; probe Δ −42,000 cents).
- `subscriptionNoiseMultiplier` and its wrappers have live callers and genuinely move advice/scouting **values**, not just metadata (stage 3; probe 519.4→517.57 and 33.315→33.905).
- `advisedVisitCostCents` is correctly source-scoped and the waiver is a real zero-cost visit (stages 4 and 6).
- The seed-1 season advances all 1460 ticks and keeps the subscription active across the year boundary (stage 8).
