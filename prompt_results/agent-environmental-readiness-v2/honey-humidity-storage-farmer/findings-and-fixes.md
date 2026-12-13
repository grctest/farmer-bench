# Findings and fixes - honey humidity storage

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 1 High, 2 Medium, 2 Low.

---

## F35-01 (High) - Storage tool regrades and revalues honey lots from caller-supplied climate

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`
  (23-77); routed at `registry-livestock-bees.ts` (260-261); grade consumed at
  sale by `src/farmbench/engine/drying.ts#effectiveGradeForLot` (1383-1400)
  and `src/farmbench/engine/markets.ts#spotQuoteForLot` (852-874).
- Why: `tempC`, `humidityPct` and `days` are read from tool arguments with
  defaults from the colony (33-39), fed to `dryStorageSuitability` and
  `apiaryStorageQuality` (43-56), then every `honey_extracted` lot is regraded
  and revalued by that result (66-77). The weather-derived persisted climate
  written by the nightly settlement (`bees-winter-storage.ts` 107-118) is
  overwritten without a check. Defaults alone (20 C, 55%, 180 days, moisture
  17.5) can grade A, so a lot can be uplifted from C to A and sold at the
  higher price. This is caller authority over a settled quality, not a quote.
- Exact fix: make `manageBeesStorage` read persisted `storageTempC`,
  `storageHumidityPct` and `storageDays` and ignore/echo caller climate, or
  clamp caller values to the persisted state; regrade lots only from the
  persisted settlement values.
- Positive regression: a caller passing `tempC: 5, humidityPct: 30` while the
  persisted state is 32 C / 80% does not raise the lot grade.
- Negative regression: with the persisted state unchanged the stored grade and
  lot value are unchanged.

## F35-02 (Medium) - One storage climate is broadcast to every colony and lot

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts`
  (57-77).
- Why: the same `tempC`/`humidityPct`/`days` and the same `stored.grade` are
  written to every apiary entry and every honey lot. A colony with its own
  cooler, or a lot harvested on a different day, cannot be managed separately;
  a single bad input downgrades all lots.
- Exact fix: key storage records by colony (and lot id for inventory),
  defaulting each to its own persisted values.
- Positive regression: storing one colony cool does not change another's
  grade.

## F35-03 (Medium) - Storage days ratchet all year and moisture/purity latch on first tick

- Evidence class: source-verified.
- Location: `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`
  (309-336) and `#dryStorageSuitability` (281-294);
  `src/farmbench/engine/bees-winter-storage.ts` (118-122); write-back
  `src/farmbench/engine/bees.ts` (1537-1538).
- Why: `storageDays` increments to 365 and is never reset per harvest or lot,
  and loss scales with `sqrt(days)`, so late-season honey carries the whole
  year's exposure. `honeyMoisturePct` and `honeyFloralPurityPct` are derived
  with `??` and persisted, so after the first tick they never reflect later
  humidity or bloom.
- Exact fix: reset/window `storageDays` when a lot is harvested or when
  conditions materially change, and derive moisture/purity from the current
  rolling climate rather than latching.
- Positive regression: honey harvested late in a dry year grades from the
  current climate, not the cumulative year.

## F35-04 (Low) - Residue read references a nonexistent apiary field

- Evidence class: source-verified.
- Location: `src/farmbench/engine/food-safety.ts#honeyResidueViolationActive`
  (986-993); real field `ApiaryState.colony.chemicalResidueViolation`
  (`bees.ts` 117).
- Why: `entry.chemicalResidueViolation` does not exist on `ApiaryState`; only
  the second check (`entry.colony?.chemicalResidueViolation`) can fire. The
  dead read suggests two authorities where there is one.
- Exact fix: delete the apiary-level check and keep the colony field.
- Positive regression: the same residue violation still blocks, and a clean
  apiary still passes.

## F35-05 (Low) - Honey product note says no grade degradation is modeled

- Evidence class: source-verified.
- Location: `src/farmbench/catalog/data/products/livestock.json` (`honey_extracted`
  row, notes) versus `src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality`
  (338-392) and `#advanceHoneyStorage` (309-336).
- Why: the catalog says "no grade degradation is modeled", but storage
  temperature/humidity/days do degrade the stored grade and price multiplier.
- Exact fix: update the note to name `apiaryStorageQuality` and its drivers.
