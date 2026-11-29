# Findings and fixes — frost-chain farmer (current re-run)

Re-audit against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping), **[A] committed-artifact**. No live provider; no source/`lat.md/`/golden/reference changes.

## Verdict

Seven stale findings re-verified; all seven still reproduce (C-01 is partial only in that a public arming tool now exists for catalog frost events, but causal kill remains weather-driven). The kill/grade/arming/buffer helpers are real; the chain is dormant on the default seed, and its wiring has four concrete gaps.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| C-01 | Critical→partial | Frost unreachable on audit seed | PARTIAL | [R][S] |
| C-02 | High | Arming has no forecast lead time | OPEN | [S] |
| C-03 | High | Harvest gate ignores the buffer | OPEN | [S] |
| C-04 | High | No protection capacity bound | OPEN | [S] |
| C-07 | High | Proxy profit | OPEN | [A][S] |
| C-05 | Medium-High | Inconsistent tender/hardiness tables | OPEN | [S] |
| C-06 | Medium | Grade haircut only | OPEN | [S] |

### C-01 — Partial: frost unreachable
[R] 0 frost event rolls on seed 1 (catalog p=0.18); days 130–275 never reach −2.2 °C (first at day 276). [S] `arm_disaster_campaign(eventId:'frost')` stages a catalog event publicly (`tools/registry/events.ts:228-262`), but `frostKillFactor`/`gradedFrostFactor` are driven by local temperature (`agronomy.ts:1308-1331`), not the event flag.
**Fix:** inject a cold night inside the growing window or couple the armed event to weather.

### C-02 — No forecast lead time
`armFrostProtection` reads `dailyWeather(seed, day).tMinC` (`water-operations.ts:218`) and sets `targetDay = clock.day` (`:301`); resolution reads same-day weather (`:343`). [S]
**Fix:** accept `targetDay`/`forecastMinC`; arm for the next night; resolve against the target night.

### C-03 — Harvest ignores buffer
`frostHarvestGate` accepts `protectedBufferC` (`weather.ts:1221,1235`), but `tools/registry-work-order-harvest.ts:442` and `tools/registry-work-orders.ts:449` omit it. [S]
**Fix:** pass `frostBufferC(field)` at both call sites.

### C-04 — No capacity bound
No `MAX_FROST_ARMS` in `src/`; `armFrostProtection` checks only duplicate/cash (`water-operations.ts:282-294`). [S]
**Fix:** per-night capacity with `CAPACITY_EXCEEDED` and an observation field.

### C-07 — Proxy profit
`cropLens('frost-chain-farmer', …, 160, 55, …)` (`lifecycle-drivers-environmental.ts:770-773`); artifact delta 1,680,000; seeds `profitable:false`. [A][S]
**Fix:** real armed-vs-unarmed driver and profitable seed.

### C-05 — Inconsistent tables
`water-rights.ts:866-874` (7 tender crops), private `weather.ts:46` (5), `agronomy.ts:211 hardinessThresholdC` (third scheme). [S]
**Fix:** one exported tender/hardiness table consumed everywhere.

### C-06 — Grade haircut only
`frostQualityRisk` multiplies value (`crop-completion.ts:2116-2120,2167`); grade from moisture/test weight (`:2230-2244`); no `frostDamagePct` in report. [S]
**Fix:** frost grade band + factor reporting.

## Previously reported — now resolved (verified)

Frost survival persisted and not overwritten by weaker guards (`water-operations.ts:333-343`) [S]; harvest override risk priced (`crop-completion.ts:2116-2168`) [S]; planting gate applies structural buffer (`registry-work-order-planting.ts:1181-1182`) [S]; three bounded structure buffers (`protected-cultivation.ts:83-104`) [S].

## Confirmed working (not findings)

`frostKillFactor`/`gradedFrostFactor` mutate stands to `failed` with `deathCause:'frost'` [S]; `armFrostProtection` posts cost and rejects duplicates/insufficient funds [S]; `advanceWaterOpsNight` resolves guards without weakening [S]; `get_extreme_outlook`/`arm_disaster_campaign` give event perception and reachability [S].

## Recommended fix order

C-01 → C-02/C-03/C-04 → C-05/C-06 → C-07.
