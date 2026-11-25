# Findings and fixes — pollination-contract-timing farmer

Original source audit of the current codebase; no live model provider, read-only probes only. Every section-4 symbol was opened in source and callers traced.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| P38-01 | **High** | Crop-bloom-timed offers generated on/after day 60 are tagged to the next crop year while projecting the current stand's bloom; settlement filters on contract year, so mid-season rentals cannot pay in-year. | 2, 4, 5, 7 |
| P38-02 | Medium-High | No pre-acceptance alignment readout (`settlementRisk` is free text; no `bloomOverlapEstimate`/`predictedFloweringDay` on offers). | 1, 4 |
| P38-03 | Medium-High | No fixed-seed timing driver/counterfactual; reference mechanic scenarios omit pollination. | 7 |
| P38-04 | Medium | Nectar-season fallback offers have no `fieldId` and can never deliver; acceptance does not warn. | 3, 6 |
| P38-05 | Low | Prompt/doc symbol `nextPollinationOffer` no longer exists (private `pollinationOffers`). | 1, 2 |
| P38-06 | Info (works) | Bloom-gated delivery settlement, 25% booking fallback, contract/seam tracking, calibrated fee band, cash/NAV posting, schema exposure. | all |

---

## P38-01 — High — next-year tagging of current-year bloom offers

- **Evidence:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:51-59` sets `yearIndex = state.clock.day < nectar_season_start_day ? yearIndex : yearIndex + 1`. The same function projects `startDay`/`endDay` from the current stand's GDD at `:91-143` (days are within the current year for a stand already growing). Settlement requires `contract.yearIndex === completedClock.yearIndex` and `startDay <= day <= endDay` (`src/farmbench/engine/bees.ts:1279-1287`) and overlap accrual has the same year filter (`:1176-1184`).
- **Why it blocks the scenario:** an offer shown as `crop in bloom` on day 100 (bloom day ~110) creates a year-1 contract for days ~110–120; it cannot settle against the year-0 bloom it was priced from, so the agent collects a booking fee for a correctly timed rental. The persona cannot reliably act on the most natural in-season offer signal.
- **Fix:** derive `yearIndex` from the projected window (`startDay` relative to the current day/year), roll only when the window genuinely crosses day 365, and translate days into the target year. Add a tool-level test: day-100 offer for a day-110 flowering stand → accept → day-111 night settles `delivery` at full fee.

## P38-02 — Medium-High — no pre-acceptance alignment computation

- **Evidence:** `PollinationOffer` (`registry-apiary-contracts.ts:21-31`) carries a string `settlementRisk`; the GDD projection (`:98-121`) and `stageForGdd` (`phenology.ts:277-291`) are not exposed as a typed overlap estimate. `get_field_status` publishes `predictedFloweringDay` separately (`phenology.ts:12-33`).
- **Why it blocks the scenario:** the agent must mentally join two tools and a year-index rule to decide whether a rental will pay; there is no `aligned/misaligned` signal before commitment.
- **Fix:** add `predictedFloweringDay`, `bloomOverlapEstimateDays`, `forageRisk` and typed `settlementRisk` to offers; optionally add `get_pollination_outlook`.

## P38-03 — Medium-High — no fixed-seed timing evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json` `mechanicScenarios` lists 12 cases, none apiary/pollination; `apiary_season_loop` is inspect-only (`runner/lifecycle-drivers.ts:765-772`); alignment tests (`tests/unit/w1-honey-pollination.test.ts:140-150`) hand-build contracts rather than driving the tool surface.
- **Why it blocks the scenario:** profitability of timing cannot be verified from published artifacts, and a tool-path regression like P38-01 is invisible to the test suite.
- **Fix:** add `pollination_timing` driver and aligned/misaligned seed-1 counterfactual; add a reference mechanic scenario.

## P38-04 — Medium — fallback offers cannot deliver

- **Evidence:** `registry-apiary-contracts.ts:157-173` builds an offer with no `fieldId`; acceptance brands seams only when `offer.fieldId !== undefined` (`:293-304`); delivery requires a seam `fieldId` (`bees.ts:1288-1292`). Result data at `:314-315` returns the contract and seams without a booking-only warning.
- **Why it blocks the scenario:** an apiary-only run following the default offer list loses 75% of every fee with no feedback until settlement.
- **Fix:** mark fallback offers `settlementRisk: 'booking-only'` and require explicit acknowledgement to accept.

## P38-05 — Low — stale symbol name

- **Evidence:** prompt §4 cites `registry-apiary-contracts.ts#nextPollinationOffer`; current source exports only `manageApiaryContracts` and keeps `pollinationOffers` private (`:43`).
- **Why it blocks the scenario:** minor documentation/tool-discovery friction only.
- **Fix:** export a `nextPollinationOffer` wrapper or update the design/prompt reference.

## P38-06 — Info (verified working, no fix required)

- Bloom-gated delivery with `stageForGdd` (`bees.ts:1294-1305`, `phenology.ts:277-291`); overlap accumulation (`:1176-1196`); 25% booking fallback (`apiary-booking-fee.ts:1`, `bees.ts:1342-1379`); contract/seam state mutation (`registry-apiary-contracts.ts:221-317`); calibrated fee midpoint (`calibrated-livestock.ts:327-334`); cash posting (`bees.ts:1389-1407`); observation fields (`observe-views.ts:1503-1510`); schema keys (`input-schema-fallbacks.ts:346-478`).

## Resolved since the prior audit

- Prior "offers follow a nectar-season window, not crop flowering" gap: field/GDD-timed offers now generated at `registry-apiary-contracts.ts:84-155`, with the nectar window as fallback only (`:157-173`).
- Prior `stageForGdd`-not-consulted-at-settlement gap: now required at `bees.ts:1294-1305`.
- Prior booking-fee fallback concern: `POLLINATION_BOOKING_FEE_SHARE` applied at `bees.ts:1342-1346`.
- Prior colony/field attribution gap: seams branded at acceptance (`registry-apiary-contracts.ts:290-304`).

## Recommended fix order

1. **P38-01** — correct year/window generation (without it, timing skill is unreachable through tools).
2. **P38-02** — expose overlap estimate on offers.
3. **P38-04** — make fallback offers explicitly booking-only.
4. **P38-03** — add driver/counterfactual and mechanic scenario.
5. **P38-05** — align symbol names/docs.
