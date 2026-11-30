# Findings and fixes — frost-chain farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: full frost chain — kill, grade, arming, capacity, buffer.

## Current findings

### F1 — Critical [S][A] Frost kill is dormant on the audit seed
`frostKillFactor`/`gradedFrostFactor` (`timing-curves.ts:242-257`, `agronomy.ts:1308-1331`) are real and mutate stands to `failed` with `deathCause:'frost'`, but the fixed audit seed produces no frost event and no growing-season night cold enough to trigger the factor. `arm_disaster_campaign(eventId:'frost')` stages a catalog event publicly, but causal kill still reads local temperature, not the event flag. **Fix:** inject a cold night inside the growing window on the audit seed or couple the armed event's temperature band into `weatherForRunDay`. **Positive regression:** the seeded year kills a tender stand with `deathCause:'frost'` before harvest. **Negative regression:** a hardy stand under the same night survives with reduced quality.

### F2 — High [S][A] Profit lens injects yield rather than pricing frost arming
`lensCounterfactuals['frost-chain-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:770-773`) is `cropLens(..., 160, 55, ['frost-free','frosted'])`, pricing an injected 160 vs 55 bu/ac; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** real armed-vs-unarmed driver with a cold-night injection, a published NAV band and a profitable seed. **Positive regression:** armed arm NAV > unarmed arm NAV under an identical seeded frost night. **Negative regression:** two arms with equal protection return equal NAV.

### F3 — Medium [S] Frost grade is a value haircut, not a visible grade band
`frostQualityRisk` multiplies lot value (`crop-completion.ts:2116-2120,2167`) while grade still derives from moisture/test weight (`:2230-2244`), and `frostDamagePct` is absent from the harvest report, so an agent cannot attribute a downgrade to frost. **Fix:** add a frost grade band driven by `frostDamagePct` and publish the applied factor pre/post settlement. **Positive regression:** a frost-bitten lot receives a lower grade band and reports the factor. **Negative regression:** a frost-free lot keeps its moisture-derived grade with factor 1.

## Resolved since the prior audit

- **Former C-03 — harvest gate ignored the structural buffer:** RESOLVED. `tools/registry-work-order-harvest.ts:461-466` and `registry-work-orders.ts:483-487` both pass `protectedBufferC: frostBufferC(field)` into `frostHarvestGate`; `frostHarvestGateForField` (`water-operations.ts`) packages the same buffer. The prompt's retained Critical caveat is no longer reproducible. [S]
- **Former C-04 — no protection capacity bound:** RESOLVED. `MAX_FROST_ARMS_PER_NIGHT = 4` (`water-operations.ts:51`) is enforced with a capacity code at `:329-337,373`. [S]
- **Former C-02 — no forecast lead time:** RESOLVED. `armFrostProtection` accepts `targetDay`/`forecastMinC` (`water-operations.ts:286-320`) and resolves against the target night. [S]
- **Former C-05 — three inconsistent tender/hardiness tables:** RESOLVED. `FROST_CROP_HARDINESS_C` (`water-rights.ts:865`) is exported and `PLANTING_FROST_HARDINESS_C` (`:887-888`) aliases it, with `MAX_FIELD_SETBACK_M` (`:1075`) bounding setback. [S]

## Verified working (not findings)

Frost survival persists and is not weakened by later guards (`water-operations.ts:333-343`); harvest override risk is priced (`crop-completion.ts:2116-2168`); the planting gate applies the structural buffer (`registry-work-order-planting.ts:1181-1182`); `protected-cultivation.ts:83-104` publishes three bounded structure buffers; `get_extreme_outlook`/`arm_disaster_campaign` give event perception and reachability. No runtime probe or artifact regeneration.
