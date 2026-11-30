# Stage 1 — Orientation

**Verdict: Partial — raw litres are visible, the stress flag is not.**

## Design intent

`lat.md/livestock.md#Apiary` covers colony state, ration and water; `lat.md/livestock-systems.md#Species-specific husbandry` covers bee husbandry; `lat.md/enterprise-economics.md#Apiary quality` covers honey grade.

## What works

- [source-verified] `colonyWaterObservation` (`bees.ts:128-137`) derives `waterL` and `waterStressed` from the persisted reserve, and declares them on `ApiaryObservation` (`:139-144`).
- [source-verified] `apiaryAlerts` publishes a medium-alert naming the exact enabling action (`manage_bees action:water with quantityL`) when stressed (`bees.ts:754-761`).
- [source-verified] `manage_bees action=inspect` returns `condition.waterL` per colony (`tools/livestock/registry-livestock-bees.ts:101-121`).

## What is broken or missing for the agent

- [source-verified] `buildObservation` never populates the declared `waterL`/`waterStressed` fields (no assignment in `observe-views.ts`); the agent sees raw litres only through `inspect_bees`, not the consolidated observation (H-02).
- [source-verified] No read publishes the dearth floor (`FORAGE_DEARTH_FLOOR`, `apiary-quality.ts:40`) or which colonies are currently in dearth beyond the stepped forage alert (`bees.ts:829`) (H-02/H-03).

## How to fix

- Populate `waterL`/`waterStressed` on each apiary observation row using `colonyWaterObservation`, and add `forageDearth` and `enablingTool: 'manage_bees'` (H-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Apiary readout exposes reserve/dearth floor/next action but not the stress flag (Medium). Open lens-level caveats: Medium Consolidated readout omits waterStressed flag (see findings-and-fixes.md).
