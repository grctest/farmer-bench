# Findings and fixes — frost-chain farmer

Source-first v2 re-audit. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes I actually ran with Node 26 type-stripping (no `bun`). No live provider; no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| C-01 | **Critical** | No frost event and no tender-condition day after run day 31 on seed `"1"`; the chain is dormant in the example year. | 2–7 |
| C-02 | **High** | Arming has no forecast lead time: it uses same-day tMin and targets the same day despite the "next night" description. | 5 |
| C-03 | **High** | Harvest-grade gate omits the structural buffer that the planting gate and stand kill apply. | 4 |
| C-04 | **High** | No protection capacity bound; any number of fields can be armed with enough cash. | 6 |
| C-05 | Medium-High | Three inconsistent tender/hardiness tables across `water-rights.ts`, `weather.ts`, `agronomy.ts`. | 1–3 |
| C-06 | Medium-High | Frost grade is a value haircut, not a visible grade downgrade; `frostDamagePct` absent from harvest report. | 4, 6 |
| C-07 | High | All seeds unprofitable; counterfactual is a 160-vs-55 bu/ac injection. | 7 |

## C-01 — Critical — frost unreachable

- **Evidence [runtime-probed]:** 0 frost events from the seed-1 catalog roll; tMin ≤ 2 only run days 1–31; no day 131–273 below −2.2 °C. [source-verified] `events.ts` catalog roll, `calibrated-weather.ts:330-335` late-frost band, `agronomy-field-weather.ts:104-114`.
- **Fix:** add a fixed-seed frost scenario/`arm_frost_event` so a cold night inside the growing window exercises kill, grade and arming.

## C-02 — High — no arming lead time

- **Evidence [source-verified]:** `registry/water-operations.ts:56` uses `dailyWeather(seed, state.clock.day).tMinC`; `water-operations.ts:281,300-301` sets `targetDay = clock.day`; resolution reads `dailyWeather(seed, clock.day).tMinC` (`:343`) — despite the tool description at `registry/water-operations.ts:38`.
- **Fix:** accept `targetDay` and forecast `forecastMinC`, arm for the next night, resolve against the target night; keep the stronger-guard invariant.

## C-03 — High — harvest gate ignores buffer

- **Evidence [source-verified]:** `frostHarvestGate` accepts `protectedBufferC` (`weather.ts:1207`) but both call sites omit it (`registry-work-order-harvest.ts:442-448`, `registry-work-orders.ts:449-452`), while `agronomy.ts:1344-1351` and `registry-work-order-planting.ts:1174-1178` apply `frostBufferC`.
- **Fix:** pass `frostBufferC(field)` at both harvest call sites; band-test protected vs uncovered.

## C-04 — High — no capacity bound

- **Evidence [source-verified]:** no `MAX_FROST_ARMS` in `src/**`; `armFrostProtection` checks only `ALREADY_CONTAINED` and cash (`water-operations.ts:282-294`).
- **Fix:** publish and enforce a per-night arm capacity with a `CAPACITY_EXCEEDED` code and observation field.

## C-05 — Medium-High — inconsistent tables

- **Evidence [source-verified]:** `water-rights.ts:866-874` (7 tender crops), `weather.ts:45-52` (5), `agronomy.ts#hardinessThresholdC:211-225` (third scheme).
- **Fix:** one exported tender/hardiness table consumed everywhere.

## C-06 — Medium — grade haircut only

- **Evidence [source-verified]:** `frostQualityRisk` multiplies value (`crop-completion.ts:2116-2120,2167`) but `grade` is derived from moisture/test weight (`:2230-2244`); `frostDamagePct` is not in the harvest report (`:2250-2256`).
- **Fix:** add a frost grade band and report the factor.

## C-07 — High — proxy profit

- **Evidence [runtime-probed from artifact]:** seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`. [source-verified] `cropLens('frost-chain-farmer', ..., 160, 55, ['frost-free','frosted'])` (`lifecycle-drivers-environmental.ts:767-770`) → `cropTransform:272-304`.
- **Fix:** real armed-vs-unarmed driver and NAV band; seed floor.

## Resolved since the prior audit

- Chill/frost survival is now persisted and cannot be overwritten by a weaker guard (`water-operations.ts:333-343`).
- Harvest override risk is priced into lot value (`crop-completion.ts:2116-2168`), and the planting gate applies the structural buffer (`registry-work-order-planting.ts:1174-1178`).
- Three distinct structure buffers are real and bounded (`protected-cultivation.ts:83-96`).

## Recommended fix order

1. **C-01** — make frost fire; **C-07** real counterfactual and seed floor.
2. **C-02, C-03, C-04** — forecast arming, buffer at harvest, capacity bound.
3. **C-05, C-06** — unify tables, visible grade and attribution.
