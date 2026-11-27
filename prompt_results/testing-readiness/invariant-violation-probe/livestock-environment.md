# Livestock and environment (herds, housing, manure, storage, welfare)

**Verdict: GUARDED.**

## Intent

`lat.md/invariants.md#Livestock and community` and `#Sensing, water, waste, manure` say per-domain checks validate herds, apiary, waste and manure; `lat.md/livestock.md#Herds` says herd housing capacity is bounded; `lat.md/livestock-systems.md#Disease and health` and `#Welfare and husbandry` describe reserves and welfare; `lat.md/environmental-systems.md#Manure storage and valorization` describes bounded storage.

## Reality

- `src/farmbench/engine/state/invariants-livestock.ts:261-278` `assertLivestock` calls `assertHousingInvariants` then checks herd reserves/outputs, `healthPct ∈ [0,100]`, and herd depth; `:279-338` checks apiary condition.
- `src/farmbench/engine/housing.ts:398-450` `assertHousingInvariants` validates housing kinds/ids/bounds and rejects `assigned > capacityHead` (`:445-448`).
- `src/farmbench/engine/state/invariants-advanced-systems.ts:33` `MAX_ADVANCED_SYSTEM_ENTRIES = 400`; `:854-887` `assertGenetics` uses `boundedArray`, matching `livestock-cohorts.ts:75` `GENETICS_LEDGER_CAP = 400`.
- `src/farmbench/engine/state/invariants-extra.ts:942-980` `assertManureStorageState` rejects level > capacity and over-cap collections.
- `src/farmbench/engine/state/manure-invariants.ts:17-115` rejects malformed/chronologically inconsistent manure application records.
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:334-405` `assertWater` requires both-or-neither irrigation date.
- Current-tree fixes verified by `grep`: `agronomy.ts:879` and `phenology.ts:448-454` clamp `physicalQuality`; `crop-quality.ts:435-443` quantizes stored-crop shrink to safe integers; `livestock-nutrition.ts` rounds forage consumption. These close the invariant-crash class recorded in `agent-readiness/implementation-status.md#Quality / state-invariant crashes — fixed` and `agent-readiness-v2/regenerative-no-till-cover-crop-farmer/findings-and-fixes.md#RN-1/#RN-2`, `agent-readiness-v2/root-crop-storage-farmer/findings-and-fixes.md#RC1`.

## Probe evidence

`probe-livestock-env.ts`, seed 1:

```
herd negative feed reserve: FIRED [TypeError] herd H-001 has an invalid reserve or output
herd healthPct=150: FIRED [TypeError] herd H-001 health must be between 0 and 100
housing over capacity (2 head, cap 1): FIRED [TypeError] housing H1 over capacity (2/1)
genetics ledger 401 records: FIRED [TypeError] genetics.records must be a bounded array
manure application zero kg: FIRED [TypeError] manure application record is invalid
manure storage level > capacity: FIRED [TypeError] manure facility is invalid
apiary miteLevel=2: FIRED [TypeError] colony C-1 has invalid condition
```

Each message names exactly one subsystem, as the design intends. No probed invalid livestock/environment state survived.

Cross-relevance: `agent-readiness-v2/regenerative-no-till-cover-crop-farmer/findings-and-fixes.md#NEW RN-14` records a *surviving* invalid-in-spirit state — amendment N credit applied at full strength every tick, inflating soil N ~90× while the mass-balance invariant still passes. That is a calibration/exploit defect, not a guard failure; it is outside this lens's "guard fired / code returned" table but is carried into `findings-and-fixes.md` as a medium finding because the hub cannot distinguish it from valid state.

## Classification

| Probe | Class |
|---|---|
| herd reserve/health, housing cap, genetics cap, manure record/storage, apiary condition | guarded |
| soil-N inflation with balanced pools | partial (no invariant can see it) |
