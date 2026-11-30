# Findings and fixes — honey-humidity-storage farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The profitable storage lens, weather→stored-honey chain, tool route and graded storage quality are resolved. Three findings remain (1 medium, 2 low): stale moisture/purity field names in the food-safety read, a storage action that broadcasts one climate to all colonies, and storage state missing from the quality tool.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F35-03 | MEDIUM | Stale moisture/purity fields in the food-safety grade read | `[source-verified]` | `engine/observe.ts:558-572`; `engine/bees.ts:197-198,214` |
| F35-02 | LOW | Storage action broadcasts one climate to all colonies; caller args override weather truth | `[source-verified]` | `tools/livestock/registry-livestock-bees-storage.ts:22-39,57-64` |
| F35-04 | LOW | `get_apiary_quality` omits storage state | `[source-verified]` | `tools/registry/foundation.ts:609-663` |

### F35-03 — MEDIUM — Stale grade fields

`observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct` via an unsafe cast; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct`, so the reported grade falls back to 18%/90% and can disagree with the settled lot. `view.smokeTaintPct` is a real `ApiaryState` field and is read correctly.
**Fix:** read the persisted `honey*` names directly.
**Regression scenarios:** positive — the food-safety grade matches the settled lot's moisture/purity; negative — the grade uses fallback defaults.

### F35-02 — LOW — One climate overwrites every colony

`manageBeesStorage` defaults args from the first honey-bearing colony but maps them over all colonies; caller args override the weather-derived state climate until the next tick. The earlier "always writes 20/55/180" claim is resolved — per-state defaults are used when no arg is passed.
**Fix:** require `colonyId` to target one colony, treat `advanceHoneyStorage` output as authoritative, bound caller `days`, and add `crystallized` to `dryStorageSuitability.issues`.
**Regression scenarios:** positive — each colony stores under its own weather-derived climate; negative — one colony's args degrade every colony's honey.

### F35-04 — LOW — Quality tool omits storage

`foundation.ts#apiaryQuality` lacks `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct` that `ApiaryObservation` carries.
**Fix:** add them to the quality row.
**Regression scenarios:** positive — the status tool shows current storage conditions; negative — the agent cannot see storage degradation without observation.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No profitable storage season | RESOLVED `[committed-artifact]` | `lotLens('honey-humidity-storage-farmer', …)` at `lifecycle-drivers-environmental.ts:907` |
| Weather never reaches stored honey | RESOLVED `[source-verified]` | `relativeHumidityForDay` → `weatherForRunDay` → `settleApiaryWinterAndStorage` → `advanceHoneyStorage` → `apiaryStorageQuality` |
| Storage action unrouted | RESOLVED `[source-verified]` | `registry-livestock-bees.ts` route |
| Storage quality fixed | RESOLVED `[runtime-probed]` | 32 C/85%/19% ×180 d → `processing`; 8 C/50%/17% → `B` |
| "Always writes 20/55/180" | RESOLVED `[source-verified]` | per-state defaults in `manageBeesStorage` when no arg is passed |

## Evidence chain (no fix needed)

`harvestCapacity`/`extractionLabour`/`buyerChannelGate` live; residue holds enforced at harvest and all sale paths; carryover cost posted; `get_bee_treatment_guard` surfaces withdrawal/hold days. No live provider or full suite was run.
