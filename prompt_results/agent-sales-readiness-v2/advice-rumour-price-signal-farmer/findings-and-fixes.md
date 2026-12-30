# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md`.
Evidence classes: `source-verified` and `runtime-probed` (fixed-seed dispatcher probes under `probes/`).

---

## F1 — Medium — Delivered price signal is pruned from `get_observation`

**Observed (seed 1):** after a day-1 `get_advice` purchase and the day-2 Night delivery, `state.extendedSystems.infoNetwork.lastPriceSignal` is populated (`adviceSignalView` returns the signal with `value: 454.54`, `errorBand: 170.5`, `signalRef: signal:advice:market_analyst:price:0:1:corn`), but `get_observation` does not expose it. `sales` keys are `['saleableLots', 'gradeDiscountLadder', 'assetSales', 'elevator']`; `marketing` is absent. The unbounded sales slice contains `marketing` with `adviceSignal` and `enablingTool: 'sell_spot'`, and totals 13,087 JSON chars.

**Evidence:** `probes/probe-observation-surface.seed1.out`; `probes/probe-signal-to-sale.seed1.out` (`DELIVERY`).

**Cause (live-caller chain):**
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` builds `slices.marketing` from `src/farmbench/engine/market-advice.ts#adviceSignalView`.
- `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` prunes it because:
  - `SALES_SLICE_CHAR_BUDGET = 900` (`observe-views-slices.ts`);
  - `SALES_SLICE_PRUNE_ORDER` starts with `buyerTerms`, then `marketing` (`observe-views-slices.ts`);
  - `SALES_SLICE_FLOOR` omits `marketing` (`observe-views-slices.ts`).
- `src/farmbench/engine/observe.ts#buildObservation` spreads the bounded `sales` slice into the observation.

**Fix (exact file/symbol):**
- In `src/farmbench/engine/observe-views-slices.ts`:
  - Add `'marketing'` to `SALES_SLICE_FLOOR`, and in the floor-trimming loop treat `marketing` specially: reduce it to `{ adviceSignal, enablingTool: 'sell_spot' }` instead of deleting the slice, so the delivered signal fits the 900-char budget.
  - Alternatively, move `adviceSignal` out of `marketing` and into the separately-budgeted `info` slice (see F4), so it is not subject to the sales budget at all.
- Add a regression test: seed a `lastPriceSignal`, call `buildObservation`, assert `observation.sales?.marketing?.adviceSignal?.signalRef` equals the delivered `signalRef`.

---

## F2 — Low — `coveredBySubscription` is true for zero-cost sources with no subscription

**Observed (seed 1, day 1, zero active subscriptions):**
`GET_ADVICE_GUIDE.sources` reports `coveredBySubscription: true` for `neighbour_coffee` (cost 0), `extension_bulletin` (cost 0), `farm_lender` (cost 0) and `equipment_dealer` (cost 0), because the code tests whether the *visit cost* is zero, not whether an active subscription covers the source.

**Evidence:** `probes/probe-orientation.seed1.out` (`GET_ADVICE_GUIDE.sources`).

**Cause (live-caller chain):**
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` computes `coveredBySubscription: advisedVisitCostCents(source.id, source.costCents, info.subscriptionRecords, current) === 0`.
- `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` returns `covered ? 0 : sourceCostCents`, so a zero list price also yields 0.

**Fix (exact file/symbol):**
- In `info-advice.ts#infoAdviceToolEntries`, compute coverage directly:
  `const covered = activeSubscriptions(info.subscriptionRecords, current).some((s) => s.coveredSourceIds.includes(source.id));`
  (`activeSubscriptions` is already exported by `info-subscriptions.ts`), and publish both `coveredBySubscription: covered` and `visitFeeCents: visitCostCents`.
- Add a unit check that with no subscriptions all `coveredBySubscription` values are `false` while free sources still report `visitFeeCents: 0`.

---

## F3 — Low — No delivery notice or alert when a pending signal becomes usable

**Observed (seed 1):** `get_observation` at day 1 shows `info.pendingAdvice` with `signalRef` and `dueAt`; after the day-2 Night pass, `pendingAdvice` is `[]` and no alert/notice references the newly delivered signal. `adviceAlerts` only warns about retained reads nearing expiry (`src/farmbench/engine/info-state.ts#adviceAlerts`), never about delivered signals.

**Evidence:** `probes/probe-rumour-and-delivery.seed1.out` (`AFTER_BUY_OBSERVATION.pendingAdvice`, `AFTER_DELIVERY_OBSERVATION.pendingAdvice`).

**Cause (live-caller chain):**
- `src/farmbench/engine/market-advice.ts#advanceAdviceNight` moves due requests from `pendingAdviceRequests` / `weatherSignalRequests` into `deliveredSignals` and sets `lastPriceSignal`, but writes no notice or alert.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` only returns `alerts: adviceAlerts(info.adviceReads, current)`, which covers expiry warnings only.

**Fix (exact file/symbol):**
- In `advanceAdviceNight` (`market-advice.ts`), for each delivered signal append a bounded notice (stable id `NOTICE-ADVICE-DELIVERED-<signalRef>`, code `ADVICE_SIGNAL_DELIVERED`, `enablingTool: signal.topic === 'price' ? 'sell_spot' : 'get_advice'`) to `state.notices`, or add a `deliveredSince`/`readySignals` list to the observation `info` slice built in `observe.ts#buildObservation`.
- Keep the existing `pendingAdvice` entry until one extra observation after delivery so the transition is observable.

---

## F4 — Low — `get_observation.info.adviceSources` is absent on a fresh run

**Observed (seed 1, fresh run):** `FRESH_OBSERVATION.infoSlicePresent: false`, because `state.extendedSystems.infoNetwork` is `undefined` until the first advice read or subscription write. The source table only appears in `get_observation` after `infoNetwork` exists (`AFTER_BUY_OBSERVATION.infoSlicePresent: true`, `adviceSourcesCount: 8`).

**Evidence:** `probes/probe-rumour-and-delivery.seed1.out` (`FRESH_OBSERVATION`, `AFTER_BUY_OBSERVATION`).

**Cause (live-caller chain):**
- `src/farmbench/engine/observe.ts#buildObservation`: `const infoView = infoNetwork === undefined ? undefined : (() => { ... adviceSources: PUBLISHED_ADVICE_SOURCES.map(...) ... })();`

**Fix (exact file/symbol):**
- In `observe.ts#buildObservation`, build the static `adviceSources` list whenever the information domain is active, independent of `infoNetwork`, or initialise the seam with `infoNetwork: { rumours: 0 }` in `buildStartingState` (`src/farmbench/engine/scenario.ts#buildStartingState`) so the `info` slice exists from day 1.
- `get_advice {}` already provides the same orientation for free, so this is a defensibility fix rather than a blocker.

---

## F5 — Info — `lat.md` still describes the dead `rumourTruthRate` alias

**Observed (source):** `src/farmbench/engine/info-network.ts#rumourTruthRate` is a deprecated alias of `clampRumourDraw` and has no live caller outside its declaration and the public export manifest. The live reliability authority is `RUMOUR_RELIABILITY` / `rumourReliability`.

**Evidence:** `rg -n "rumourTruthRate" src/` → only `info-network.ts` and `api-manifest.json`; `lat.md/information-programs.md` (Advice and rumours) currently states `rumourTruthRate` sets truth frequency.

**Fix:** update `lat.md/information-programs.md` to point at `RUMOUR_RELIABILITY` and remove the `rumourTruthRate` alias (or mark it clearly in docs as a deprecated compatibility symbol). `lat.md` is out of write scope for this audit.

---

## F6 — Info — Full 365-day season loop not simulated (runtime cost)

**Measured:** three consecutive `advance_one_day` calls at reduced realism (`cellM: 10`, `livestockDetail: 'herd'`, seed 1) took 17.81 s, 17.91 s and 18.00 s per day. The committed full-year bench (`realism/bench/bench.json`, seed 1, `cellM: 1`) records `totalMs: 2,407,857.72` for a single blank year. A full advice-driven 365-day iteration would therefore take hours.

**Evidence:** `/tmp` timing run (see 08-settlement-and-evidence.md) and `realism/bench/bench.json`.

**Impact:** the settlement effect is proven on seed 1 (guided vs control sale on day 3; expiry refusal on day 9), but a season-wide advice-driven NAV comparison is not. This is an evidence gap rather than a code defect.

**Fix / next step:** add a lightweight headless full-year driver with a reduced system set (or a cached tick-fixture) for advice-loop probes, so audits can repeat the 365-day claim without a `realism_v1` grid tick per day.

---

## No defect found

- `PUBLISHED_ADVICE_SOURCES` values are live, published and consumed.
- `adviceObservation` is seeded, biased and lagged; read responses are provisional and delivered signals are decision-usable.
- `RUMOUR_RELIABILITY` bands are applied on the live `get_observation` path; `seededBriefingRumours` is deterministic.
- `infoAdviceToolEntries` and `infoValueToolEntries` are registered and reachable; `signalRef` is in the provider-facing `sell_spot` schema.
- `sell_spot` rejects caller price marks (`CALLER_PRICING_IGNORED`), unknown signals (`UNKNOWN_ID`), wrong-crop signals (`ADVICE_SUBJECT_MISMATCH`) and stale signals (`STALE_ADVICE`), and the engine quote remains authoritative.
