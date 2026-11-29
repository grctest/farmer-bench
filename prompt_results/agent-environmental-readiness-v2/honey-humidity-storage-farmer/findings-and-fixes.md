# Findings and fixes — honey-humidity-storage farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F35-03 | MEDIUM | Stale moisture/purity fields in food-safety grade read | `source-verified` | `engine/observe.ts:558-572` |
| F35-02 | LOW | Storage action broadcasts one climate to all colonies; caller args override weather truth | `source-verified` | `tools/livestock/registry-livestock-bees-storage.ts:22-39,57-64` |
| F35-04 | LOW | `get_apiary_quality` omits storage state | `source-verified` | `tools/registry/foundation.ts:609-663` |

### F35-03 — MEDIUM — stale grade fields in food-safety observation

`observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct` via unsafe cast; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`), so reported grade falls back to 18%/90% and can disagree with the settled lot. Refinement: `view.smokeTaintPct` **is** a real `ApiaryState` field (`bees.ts:214`), so only two of three reads are stale (the prior "two of three" note is retained but the smoke read is correct).
**Fix:** read the persisted `honey*` field names directly.

### F35-02 — LOW — one climate overwrites every colony

`manageBeesStorage` defaults args from the first honey-bearing colony (`:22-39`) but maps them over all colonies (`:57-64`); caller args override the weather-derived state climate until the next tick. The former "always writes 20/55/180" claim is resolved — per-state defaults are used when no arg is passed.
**Fix:** target a single colony (require `colonyId`), treat `advanceHoneyStorage` output as authoritative, bound caller `days`, and add `crystallized` to `dryStorageSuitability.issues`.

### F35-04 — LOW — quality tool omits storage

`foundation.ts#apiaryQuality` lacks `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct` that `ApiaryObservation` carries. **Fix:** add them to the quality row.

## Previously reported, now fixed (no longer reproducing)

- **No profitable storage season** — `lotLens('honey-humidity-storage-farmer', …, 'dry-store','humid-store')` at `lifecycle-drivers-environmental.ts:907`. `committed-artifact`.
- **Weather never reaches stored honey** (explicit prompt gap check) — chain `relativeHumidityForDay` (`weather.ts:416`) → `weatherForRunDay` (`:1611`) → `settleApiaryWinterAndStorage` (`bees-winter-storage.ts:107-130`) → `advanceHoneyStorage` → `apiaryStorageQuality` is live. `source-verified`.
- **Storage action unrouted** — `registry-livestock-bees.ts:144-145`. `source-verified`.
- **Storage quality fixed** — runtime probe: 32 °C/85%/19% ×180 d → `processing`; 8 °C/50%/17% ×180 d → `B` (crystallized). `runtime-probed`.

## Working mechanics

`harvestCapacity`/`extractionLabour`/`buyerChannelGate` live; residue holds enforced at harvest and all sale paths (`registry-apiary-harvest.ts:36,83`); carryover cost posted (`registry-livestock-bees-storage.ts:80-113`); `get_bee_treatment_guard` surfaces withdrawal/hold days (`tools/livestock/bees.ts:64-88`).
