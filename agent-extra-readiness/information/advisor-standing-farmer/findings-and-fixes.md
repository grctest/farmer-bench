# Findings and fixes — advisor-standing farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: `advisorAdvice` has no live caller; no standing-weighted advice exists

**File/symbol:** `src/farmbench/engine/advisories.ts#advisorAdvice:52-71` — builds an `AdvisorReport` from `{cashCents, fieldCount}` and a 3-band `cashBand` (`:28-32`): `short`/`tight`/`clear`. It has no standing parameter and never calls `standingRating`.

**Live-caller chain:** a `src/` + `scripts/` grep for `advisorAdvice` finds only its definition (`advisories.ts:52`) and the public re-export at `src/farmbench/public/engine.ts:9`. No tool, dispatcher route, night pass, or settlement path calls it. The only real advice call is `get_advice` at `src/farmbench/tools/registry/info-advice.ts:41-255`, which calls `adviceObservation` (`:184`) but never `advisorAdvice`.

**`--seed 1` probe:** `advisorAdviceDirect` returned its 2 lines when called directly, but no `invokeTool` result ever contained them; free advice came from the hard-coded string at `info-advice.ts:82-89` instead.

**Impact:** the audit's headline contract — "published advisor standing bands are a live trust signal that changes advice weighting" — is unimplemented on every production path. `lat.md/engine-support.md#Advisories and evidence:13-17` describes `advisorAdvice` as a live builder of advice reports; that is false.

**Fix:** (1) call `advisorAdvice({ cashCents, fieldCount, standing })` from both branches of `get_advice` (`info-advice.ts:77-91` and `:236-251`); (2) extend its input with the standing band and fold that band into the reported lines/weight; (3) delete the now-duplicated inline string at `info-advice.ts:82-89`; (4) add a test asserting `get_advice` output changes when the band changes.

---

## F2 — High: `standingRating` is display-only; a band change is inert across advice and work orders

**File/symbol:** `src/farmbench/engine/advisories.ts#standingRating:36-49` → sole live caller `src/farmbench/tools/registry/observe.ts#get_standing:1120-1143` (call at `:1126`). The handler returns `{ state, code:'OK', data:{ standing, cashCents, debtCents, operatingLineCents, reputation, community } }` with the unchanged input `state` (`:1131-1142`).

**Live-caller chain:** `TOOL_REGISTRY` → `observeToolEntries` → `get_standing` → `standingRating`; no edge continues to `advisorAdvice`, `adviceObservation`, `settledLotPriceCents`, or `postLedgerEntry`.

**`--seed 1` probe:** cloned finance blocks produced bands `good` → `watch` → `poor` in `get_standing.standing`, but paid advice was `{ value:350.48, error:109.52 }` at all three (`paidValueEqualAcrossStandingBands:true`) and `plant_field {fieldId:'F-001',cropId:'corn',seedUnits:100}` returned a byte-identical `WO-001` (`plantFieldResultEqualAcrossBands:true`). No cash or state changed with the band.

**Impact:** the band is a label on a snapshot, not a signal. The prompt's requirement that a band change alter a `get_field_status`-visible decision is unmet — `src/farmbench/tools/registry/observability.ts#get_field_status:94` has no standing/advice/weight field.

**Fix:** define `standingAdviceWeight(band)` in `advisories.ts`, multiply it into `get_advice`'s `fidelityMultiplier`/value (`info-advice.ts:162-184`), echo `standingBand`/`standingWeight` into `get_field_status`/`buildObservation`, and add the seed-1 regression from F1.

---

## F3 — High: no per-advisor standing/trust signal is modeled; the live price path is a different system

**File/symbol:** `src/farmbench/engine/reputation.ts#reputationPriceMultiplier:61-64` is a live settlement signal with callers `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:109-135` (`:129`, reached from `tools/registry/markets.ts:440`, `market-channels.ts:523-530`, `logistics.ts:721-754`, `markets-specialty.ts:744`), `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833` (`:831`, reached from `tools/registry/markets.ts:201`), and `#counterpartyReputationMultipliers:103-113` (`:110`, reached from `marketing-contracts.ts:687`). It reads `state.reputation` scores — **never** a `StandingBand`.

**Live-caller chain that does *not* exist:** there is no advisor-standing record (keyed by `sourceId`) anywhere in `state`; `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:48-129` carry static `accuracy`/`bias`, and `get_advice` increments only `adviceVisits` (`info-advice.ts:231`). A separate local named `standing` at `src/farmbench/tools/registry/market-channels.ts:365` (`priorSales?.counterpartyStanding?.[channelId] ?? 70`) feeds sale pricing (`:521`, `:530`) and is easily mistaken for the `get_standing` band, but is not connected to it.

**`--seed 1` probe:** `reputationPriceMultiplier(0)=0.95`, `(50)=1.0`, `(100)=1.05`; varying the standing band left every sale-price input unchanged.

**Impact:** `lat.md/community-welfare.md#Counterparty reputation:19-23` correctly describes reputation pricing, but the lens's advisor-trust signal does not exist, so the analogous live effect cannot be attributed to standing. `observe.ts:1124` compounding the confusion by describing `get_standing` as "Return counterparty standing" while its headline field is a financial band.

**Fix:** add a per-source standing record to the info-network state, move it on advice accuracy/settlement, and pass it into both `adviceQualityMultiplier` and a standing-aware price/fidelity path; rename the `market-channels.ts:365` local to `counterpartyStanding` and correct `observe.ts:1124`.

---

## F4 — Medium: conflict-of-interest fidelity helpers are dead; conflict data never reduces the error band

**File/symbol:** `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:339-347` states that it "fold[s] both source quality and conflict of interest into the sensor/subscription multiplier computed by callers." Its only callees are `adviceBiasScore` (`:320-325`) and `adviceConflictDiscount` (`:328-331`), and `adviceQualityMultiplier` itself has **no caller** in `src/` or `scripts/` and is not re-exported by `public/engine.ts` / `public/engine-misc.ts`.

**Live-caller chain:** the real fidelity path is `get_advice` → `marketSensorMultiplier`/`weatherSensorMultiplier` + `adviceSubscriptionMultiplier` → `fidelityMultiplier` (`info-advice.ts:151-165`) → `adviceObservation` (`:184`). `adviceQualityMultiplier` is absent from that chain.

**Observed at `--seed 1`:** paid advice for the clean `extension_bulletin` published `conflictOfInterest:false` and `observationFidelity` derived only from sensors/subscriptions (the multi-band probe reused this source). The code chain at `info-advice.ts:151-165` has no conflict input, so a conflicted source such as `crop_consultant` receives the same sensor/subscription-only fidelity; `get_advice` publishes `conflictOfInterest` (`:248`) but no conflict-adjusted error band. (A direct two-source fidelity comparison probe was attempted but blocked when a parallel process corrupted `src/farmbench/engine/soil-grading.ts` mid-session; the live-caller chain above is the primary evidence.)

**Impact:** a source that sells what it recommends is displayed as conflicted but priced with the same fidelity as a clean source, contradicting `info-network.ts:333-347`.

**Fix:** fold `adviceQualityMultiplier(source.id)` into `fidelityMultiplier` at `info-advice.ts:162-165`; re-export the helper from `src/farmbench/public/engine.ts` (where `adviceBiasScore`/`adviceConflictDiscount` already appear at lines 276-277); add a test showing a conflicted source's error band is wider.

---

## F5 — Medium: `get_advice` reimplements `advisorAdvice` and drops the published `short` band

**File/symbol:** `src/farmbench/tools/registry/info-advice.ts#get_advice:82-89` hard-codes `cashCents < 0 ? 'Cash is negative…' : 'Monitor weather…'`. This duplicates `advisorAdvice`'s `cashBand` (`advisories.ts:28-32`) but collapses three bands to two.

**Live-caller chain:** the free branch is reached by `invokeTool(session, 'get_advice', {})` (no source). `advisorAdvice` is never called here (see F1).

**`--seed 1` probe:** a debt-driven `watch`/`poor` band with positive cash still returned `freeAdviceText: "Monitor weather, fields, and equipment condition."`; only a negative-cash clone returned the "Cash is negative…" string. The `short` band's specific line (`advisories.ts:67`) was never observed.

**Impact:** the published three-level guidance is lost, and the free text does not track the actual standing band the tool separately reports.

**Fix:** replace lines 82-89 with `const report = advisorAdvice({ cashCents: state.finance.cashCents, fieldCount: state.fields.length }); ... data: { advice: report.lines, ... }`.

---

## F6 — Medium: `get_advice` and `get_info_network` do not surface the band or the weighting applied

**File/symbol:** `src/farmbench/tools/registry/info-advice.ts#get_advice:236-251` published data keys omit any standing/weight; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165` has no standing/weight field.

**Live-caller chain:** `get_advice` → `infoAdviceToolEntries` → `TOOL_REGISTRY`; `get_info_network` → `observeToolEntries` → `TOOL_REGISTRY`; neither imports `advisories.ts`.

**`--seed 1` probe:** `paidTopKeysHasStanding:false`; `infoNetworkMentionsStanding:false`; `infoNetworkKeys` = `adviceVisits, catalogue, forecastSubmissions, installedSensorCount, knowledgeFlags, marketingPlan, marketingPlanEvaluation, rumours, scouting, sensors, stripTrials, subscriptions`.

**Impact:** the prompt's explicit requirement — payloads must surface the band *together with* the weighting actually applied — is unmet; an agent cannot verify a trust signal even if one existed.

**Fix:** add `standingBand` and `standingWeight` to both payloads; rename `observationFidelity` to `sensorSubscriptionFidelity` unless it is made standing-aware.

---

## F7 — Low: `adjustedRiskRate` (and its only callee `knowledgeFlagReduction`) have no live caller

**File/symbol:** `src/farmbench/engine/info-network.ts#adjustedRiskRate:494-505` applies each held flag's `knowledgeFlagReduction` (`:485-491`). It is re-exported publicly (`public/engine.ts:267`, `public/engine-misc.ts:81`) but has no caller in `src/` or `scripts/`; `knowledgeFlagReduction` is called only by it.

**Live-caller chain:** `attendEvent` (`info-network.ts:386-425`, reached from `tools/registry/info-events.ts:57`) grants a `flagId`, but nothing feeds held flags into `adjustedRiskRate` on any Night hazard path.

**Impact:** the documented "knowledge flag reduces risk" guarantee (`lat.md/information-programs.md#Advice and rumours:7-11`, `info-network.ts:475-504`) is advisory-only; flags are stored but never lower a risk rate.

**Fix:** call `adjustedRiskRate(baseRate, info.knowledgeFlags ?? [])` in the relevant Night hazard pass (e.g. `src/farmbench/engine/safety-system.ts`), or remove the reduction claim from the docs and publish the flag as a record only.

---

## F8 — Low (adjacent): negative-cash farms cannot afford even a cost-0 advice read

**File/symbol:** `src/farmbench/tools/registry/info-advice.ts:108-117` checks `if (state.finance.cashCents < visitCostCents)` before any advice read. For `extension_bulletin` (`costCents: 0`, `info-network.ts:60-68`), `visitCostCents` is 0, so any negative cash fails with `INSUFFICIENT_FUNDS`.

**`--seed 1` probe:** the negative-cash `watch` clone (`cashCents: -50,000`) returned no paid observation (`paidObservation: {}`, code `INSUFFICIENT_FUNDS`), while the debt-driven `watch`/`poor` clones with positive cash succeeded. So the very band where guidance matters most cannot receive a free read.

**Impact:** marginal to the lens, but it blocks the standing-vs-advice contrast at negative cash and makes the "free" source not free for distressed farms.

**Fix:** treat `visitCostCents <= 0` as always affordable (skip the cash check when the visit costs nothing), while still charging real fees for paid sources.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `advisorAdvice` has no live caller; no standing-weighted advice exists |
| F2 | High | `standingRating` display-only; band change leaves advice and `plant_field` byte-identical |
| F3 | High | No per-advisor trust signal; live `reputationPriceMultiplier` is a separate system |
| F4 | Medium | `adviceQualityMultiplier`/conflict helpers dead; conflict data never lowers fidelity |
| F5 | Medium | Free advice reimplements `advisorAdvice` and loses the `short` band |
| F6 | Medium | `get_advice`/`get_info_network` omit band and applied weighting |
| F7 | Low | `adjustedRiskRate`/`knowledgeFlagReduction` have no live caller |
| F8 | Low | Negative-cash farms cannot afford a cost-0 advice read |
