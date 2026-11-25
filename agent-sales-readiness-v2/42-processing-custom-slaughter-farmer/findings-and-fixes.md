# Findings and fixes — processing custom slaughter farmer

Severity-ranked findings from an original, source-verified audit of the custom-slaughter loop against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; several v1 gaps are now closed and are listed under **Resolved since v1**. The fixed-seed probe was attempted three times and blocked by EIO, so no runtime figures are claimed. [[lat.md/livestock-systems#Movement, processing, and reportables]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Processor slot usage is keyed to the booking day, not the fourteen-day pickup day. | 2, 4, 5 |
| F-02 | Medium | Phantom `reschedule_processing_pickup` still advertised; real `get_processor_queue` missing from fallback schema. | 5 |
| F-03 | Medium | No dressed-value/welfare/pickup observability; processing opportunity has no quote. | 1, 6, 8 |
| F-04 | Medium | `send_to_processing` books cash but never updates buyer standing. | 8 |
| F-05 | Low | `NO_DELIVERY_SLOT` rejection has no `enablingTool` or next slot. | 1, 4 |
| F-06 | Medium-High | No committed 365-day processing evidence; baseline has no processing mechanic scenario. | 8 |
| F-07 | **Info (works)** | Acceptance helper wired with catalog weight bands; send mutates herd, slots and receivables; Night settlement to cash; caller prices rejected. | 2–4, 6, 7 |
| F-08 | Info | Fixed-seed probe unavailable: three attempts failed with EIO before any run started. | 7, 8 |
| F-09 | Medium | Acceptance gate omits quarantine/withdrawal flags; two divergent receivable builders. | 3, 7 |

---

## F-01 — Medium-High — slots metered on booking day, not pickup day

- **Evidence:** `usageKey = ${state.clock.yearIndex}-${state.clock.day}` at `src/farmbench/tools/registry/markets.ts:980`, usage written at `:1171-1174`, but the scheduled item's `dueDay` is `slot.slotDay` (`:1134-1145`). `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:72`) reads only current-day usage. Cap is `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`src/farmbench/engine/livestock-processing.ts:34`).
- **Effect:** two pickups booked today for different future days consume the same 500-head bucket; reported `remainingToday` for a future pickup is wrong, so "slots constrain bookings" is only true within a single booking day.
- **Fix:** re-key usage to `(dueYearIndex, dueDay)` in both `send_to_processing` and `manageProcessorQueue`; add a seeded test that day-15 and day-20 bookings each see the full cap. [[lat.md/livestock-systems#Movement, processing, and reportables]]

## F-02 — Medium — phantom reschedule tool, missing queue schema

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` still lists `reschedule_processing_pickup` (`['action','pickupDay','pickup_day','scheduledItemId']`) with no registration or handler anywhere in `src/`; `get_processor_queue` is registered at `src/farmbench/tools/registry/markets.ts:1261-1272` but has no schema entry. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a provider sees a tool it cannot call and may miss arguments for the one it can; a booked fourteen-day pickup cannot be moved despite the description inviting forecast timing (`markets.ts:898-899`).
- **Fix:** implement the reschedule tool with pickup-day capacity checks or delete it; regenerate the fallback schema with `get_processor_queue` and add a registry-vs-schema coverage test.

## F-03 — Medium-High — dressed value and pickup risk not observable

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, alert assembly in `src/farmbench/engine/observe-views.ts:1757-1802`) has no processing quote; the `livestock_processing` opportunity (`src/farmbench/engine/profit-opportunities.ts:151-155`) carries no quote; the payout is computed only inside the tool (`markets.ts:1013-1050`).
- **Effect:** the agent cannot see dressed value, welfare multiplier, dressing percentage or pickup timing before committing, so it cannot plan a processor-linked season through observation alone. [[lat.md/tools#Observations]]
- **Fix:** add a `processing` observation view with projected payout, welfare, pickup day and slot capacity plus `enablingTool:'send_to_processing'`.

## F-04 — Medium — no buyer-standing effect

- **Evidence:** `recordSaleReputation` is not called anywhere in `send_to_processing` (`src/farmbench/tools/registry/markets.ts:891-1207`), while other sale paths do (e.g. `src/farmbench/tools/livestock/registry-livestock-sales.ts`). [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** dressed value reaches cash and receivables but never buyer standing, so processing sales cannot earn better future terms and one of the brief's settlement destinations stays untouched.
- **Fix:** call `recordSaleReputation` with a processing counterparty key and the engine payout; assert standing changes in a seed-1 regression.

## F-05 — Low — slot rejection not actionable

- **Evidence:** `NO_DELIVERY_SLOT` result data (`src/farmbench/tools/registry/markets.ts:999-1011`) contains plan/capacity/usage but no `enablingTool` and no `nextSlotDay`.
- **Effect:** the persona's "delivery outside available slots expects a rejection citing the enabling tool" gets a code without a next step.
- **Fix:** add `enablingTool` (a real slot/reschedule tool once F-02 lands) and `nextSlotDay` from `slotPlan.deferred`.

## F-06 — Medium-High — no full-season processing evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:1-45` and its 12 mechanic scenarios (`:48-330`) have no processing case; `src/farmbench/runner/scripted.ts:1013-1216` never calls `send_to_processing`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no published counterfactual shows dressed value changing cash, NAV or score over 365 days.
- **Fix:** add a `processing_receivable` driver/scenario that sends on day 1, advances to day 15, verifies cash/receivables deltas, and publishes score/NAV bands.

## F-07 — Info (works) — acceptance and settlement mechanics are live

- **Evidence:** `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:535-570`) has its single production caller at `src/farmbench/tools/registry/markets.ts:1084-1096`, with catalog-derived weight bounds at `:1074-1092`; rejection maps to `DELIVERY_REJECTED` at `:1097-1111`; its `priceMultiplier` reaches the receivable at `:1112-1145`. Night settlement is wired at `src/farmbench/engine/market-system.ts:249,713-773`. Caller prices are never read; payouts come from catalog prices (`markets.ts:1013-1049`).
- **Effect:** the narrow sales tech tree is genuinely reachable and settled — dressed value and welfare premiums are real receivables/cash, not advisory output. [[lat.md/validity-evidence#Baselines]]
- **Fix:** none; preserve with the existing regressions (`tests/unit/w2-processing.test.ts:159-203`, `tests/unit/engine/livestock-depth-e.test.ts:369-405`).

## F-08 — Info — probe availability

- **Evidence:** three `./node_modules/.bin/bun run farmbench run --seed 1` attempts failed before running with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; `/workspace/.tools/bun` was absent. No model provider was invoked and no result was fabricated.
- **Effect:** runtime evidence is unavailable; findings rest on source-verified caller chains plus the committed baseline.
- **Fix:** retry on a stable mount and pin a reproducible send/settle probe script; keep caller chains as portable evidence. [[lat.md/validity-evidence#Automated evidence assembly]]

## F-09 — Medium — duplicated gate inputs and receivable builders

- **Evidence:** `processorDeliveryAcceptance` can reject `quarantine`/`withdrawal` (`livestock-processing.ts:541-543`) but `send_to_processing` passes neither flag (`markets.ts:1084-1096`); `livestockSaleGate` checks them at `:947-979`. `send_to_processing` wraps due days with `dueDay > 365 ? dueDay - 365 : dueDay` (`:1137`), while `processorPickupFromSale` (`livestock-processing.ts:131-149`) uses modulo and is called by `src/farmbench/tools/livestock/registry-livestock-sales.ts`.
- **Effect:** two owners for the same gates and two builders for one fourteen-day receivable can drift, especially at year boundaries.
- **Fix:** pass full gate context into acceptance (or remove its duplicate branches) and route both builders through `processorPickupFromSale` with a day-360 parity test.

## Resolved since v1

- **v1 F-01 (acceptance helper bypassed)** is fixed: `processorDeliveryAcceptance` is now called by `send_to_processing` at `src/farmbench/tools/registry/markets.ts:1084-1096` and maps `accepted:false` to `DELIVERY_REJECTED` at `:1097-1111`.
- **v1 F-10 (caller-controlled weight bands)** is fixed: bounds are derived from catalog `min_weight_kg`/`max_weight_kg` or `weight_kg × 0.6/1.4` at `src/farmbench/tools/registry/markets.ts:1074-1092`.
- **v1 F-07 (Night settlement)** is verified live at `src/farmbench/engine/market-system.ts:249,713-773` (still present, not a new gap).
- **v1 F-08 (probe availability)** was environment-specific then and is blocked by EIO now; recorded as F-08 above rather than claimed as a mechanic defect.

## Recommended fix order

1. **F-01** — re-key processor slot usage to pickup day so capacity metering is correct.
2. **F-02, F-05** — implement/remove the phantom reschedule tool, add `get_processor_queue` to the schema, and make slot rejections actionable.
3. **F-03** — publish dressed-value/welfare/pickup observability so an agent can plan the sale.
4. **F-04, F-06** — move processing value into buyer standing and add a full-season processing scenario.
5. **F-09, F-07, F-08** — unify gate inputs and receivable builders; preserve verified mechanics and re-run the probe when the mount permits.
