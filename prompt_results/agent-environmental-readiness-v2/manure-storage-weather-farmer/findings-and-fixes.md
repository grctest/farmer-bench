# Findings and fixes — manure-storage-weather-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### Medium — Compost winter-spread gate uses generator weather, not regime-aware weather [source-verified]
applyFinishedCompost (:888) checks the winter/frozen spread gate with generator-seeded weather rather than the regime-aware dailyWeather the season consumes, so a seeded cold spell can be missed at the gate.

**Fix:** Resolve the winter-spread gate from weather.ts#dailyWeather/weatherYearFor for the current day, reusing the same regime-aware source as the Night system.

**Positive regression:** A frozen day blocks finished-compost spreading in both status and the gate.

**Negative regression:** A thawed day allows it; a caller-supplied winter boolean is ignored without state-issued variance.

### Low — Status emits alert ids only, dropping message/severity/enabling tool [source-verified]
The storage status returns alert ids rather than full alert objects, so the agent cannot see the message, severity or enabling tool behind an overflow/turn-due alert.

**Fix:** Return {id,message,severity,enablingTool} objects in the storage status from observe-alerts.ts.

**Positive regression:** An overflow alert tells the agent which action to take.

**Negative regression:** A facility with no alerts returns an empty list; no duplicate alert ids.

### Low — No paired storage/export counterfactual lens [source-verified]
No manure-storage-weather-farmer lens exists in the runner environmental drivers/baseline artifact, so the cash/nutrient advantage of timely composting/haul-export versus overflow is unproven.

**Fix:** Add a paired cropLens comparing managed storage/export against overflowed storage at the same seed, asserting nutrient/cash and NAV delta.

**Positive regression:** The managed arm retains nutrient value and pays no overflow cost.

**Negative regression:** The overflow arm takes the bounded rider once; lens id drift fails loudly.

## Resolved since the prior audit

- **Uneven fill split / missing status fields / hardcoded weather seed — RESOLVED.** manure-storage.ts#dailyManureKg (:470) uses per-head baselines with even pooled split, manure-management.ts#mmpCadenceStatus (:92) and storage status expose capacity/freeboard/fill, and advanceManureStorageNight takes the season seed from finance-system.ts:201. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- manure-storage.ts#registerManureFacility (:334), #dailyManureKg (:470), #advanceManureStorageNight, #haulManure (:664), #applyFinishedCompost (:888) **[source-verified]**
- tools/registry/manure-storage.ts#manureStorageToolEntries; manure-management.ts#mmpCadenceStatus (:92) **[source-verified]**
- diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG (:290); waste-system.ts#POLLUTION_RIDER_PREMIUM_RATE (:662) **[source-verified]**
- finance-system.ts:201 Night caller; weather.ts#dailyWeather **[source-verified]**

