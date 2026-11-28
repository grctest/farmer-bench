# Findings and fixes — frost-chain farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| C-01 | **Critical** | Frost unreachable | OPEN | 2-7 |
| C-02 | **High** | Arming has no forecast lead time | OPEN | 5 |
| C-03 | **High** | Harvest gate ignores the buffer | OPEN | 4 |
| C-04 | **High** | No protection capacity bound | OPEN | 6 |
| C-05 | **Medium-High** | Inconsistent tender/hardiness tables | OPEN | 1-3 |
| C-06 | **Medium** | Grade haircut only | OPEN | 4,6 |
| C-07 | **High** | Proxy profit | OPEN | 7 |

## C-01 — Critical — Frost unreachable (OPEN)

- **Evidence [runtime-probed]:** 0 frost events on seed "1"; tMin ≤ 2 only run days 1–31; no day 131–273 below −2.2 °C. [source-verified] frost catalog roll, late-frost band, tender-condition gate.
- **Why it blocks:** The whole chain is dormant in the example year.
- **Fix:** Add a fixed-seed frost scenario/`arm_frost_event` so a cold night inside the growing window exercises kill, grade and arming.

## C-02 — High — Arming has no forecast lead time (OPEN)

- **Evidence [source-verified]:** `armFrostProtection` uses `dailyWeather(seed, clock.day).tMinC` (`water-operations.ts:218`) and sets `targetDay = clock.day` (`:301`); resolution reads same-day weather (`:343`).
- **Why it blocks:** The agent cannot arm ahead of a cold night as the tool description promises.
- **Fix:** Accept `targetDay`/`forecastMinC`, arm for the next night, resolve against the target night.

## C-03 — High — Harvest gate ignores the buffer (OPEN)

- **Evidence [source-verified]:** `frostHarvestGate` accepts `protectedBufferC` (`weather.ts:1203`) but `registry-work-order-harvest.ts:442-448` and `registry-work-orders.ts:449-452` omit it, while plant/kill apply `frostBufferC`.
- **Why it blocks:** A protected field is still graded as exposed at harvest.
- **Fix:** Pass `frostBufferC(field)` at both harvest call sites; band-test protected vs uncovered.

## C-04 — High — No protection capacity bound (OPEN)

- **Evidence [source-verified]:** No `MAX_FROST_ARMS` in `src/**`; `armFrostProtection` checks only `ALREADY_CONTAINED` and cash (`water-operations.ts:282-294`).
- **Why it blocks:** Any number of fields can be armed with enough cash; capacity is not a decision.
- **Fix:** Publish and enforce a per-night arm capacity with a `CAPACITY_EXCEEDED` code and observation field.

## C-05 — Medium-High — Inconsistent tender/hardiness tables (OPEN)

- **Evidence [source-verified]:** `water-rights.ts:866-874` (7 tender crops), `weather.ts:45-52` (5), `agronomy.ts#hardinessThresholdC:212` (third scheme).
- **Why it blocks:** Gating and kill disagree on which crops are tender.
- **Fix:** One exported tender/hardiness table consumed everywhere.

## C-06 — Medium — Grade haircut only (OPEN)

- **Evidence [source-verified]:** `frostQualityRisk` multiplies value (`crop-completion.ts:2116-2120,2167`) but grade derives from moisture/test weight (`:2230-2244`); `frostDamagePct` absent from harvest report.
- **Why it blocks:** No visible grade downgrade or attribution.
- **Fix:** Add a frost grade band and report the factor.

## C-07 — High — Proxy profit (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `cropLens("frost-chain-farmer", …, 160, 55, …)` (`runner/lifecycle-drivers-environmental.ts:767-770`).
- **Why it blocks:** No fixed-seed reward for correct chaining.
- **Fix:** Real armed-vs-unarmed driver and NAV band; seed floor.
## Previously reported — now resolved (verified in current source)

- Chill/frost survival is persisted and cannot be overwritten by a weaker guard (`water-operations.ts:333-343`).
- Harvest override risk is priced into lot value (`crop-completion.ts:2116-2168`) and the planting gate applies the structural buffer (`registry-work-order-planting.ts:1174-1178`).
- Three distinct structure buffers are real and bounded (`protected-cultivation.ts:83-96`).

## Recommended fix order

1. C-01 — make frost fire; C-07 — real counterfactual and seed floor.
2. C-02, C-03, C-04 — forecast arming, buffer at harvest, capacity bound.
3. C-05, C-06 — unify tables, visible grade and attribution.
