# Findings and fixes - canola

All findings are **source-verified** against the current tree. No runtime probe was performed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

---

## CAN-01 - Default zoned harvest bypasses canola moisture/grade/shatter/nutrient settlement

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:488-497`; `src/farmbench/engine/crop-zones.ts:1082-1147`; `src/farmbench/engine/scheduler/index.ts:2455-2512`
- **Claim vs current source:** The design settles moisture, grade, shatter and nutrient export at harvest. The default opening attaches zones (`src/farmbench/engine/scenario.ts:720-745`); for zoned D/E orders the scheduler fans out to `applyZoneDECommit` and skips `applyCropWorkOrderCompletion` (`scheduler/index.ts:2455-2512`). `applyZoneDECommit` calls `harvestZone` with no `moisturePct`, `combineLossPct` or `testWeight` and never calls `settleCropNutrientsAtHarvest` (`crop-zone-commit.ts:488-497`; `crop-zones.ts:1082-1094`).
- **Why it matters:** On the default path a canola lot is minted without real harvest moisture, moisture-coupled loss or a soil-nutrient debit. The full settlement in `crop-completion-harvest.ts` is not exercised for the default opening.
- **Exact fix:** In `applyZoneDECommit`, derive and pass `moisturePct`, `combineLossPct`, `testWeight` into `harvestZone`, and reconcile nutrient export after minting; or route zoned harvest through `applyCropWorkOrderCompletion` per zone.
- **Positive regression:** harvest canola at 12% moisture on a zoned field; the lot carries 12%, a 50 lb/bu test weight, moisture-coupled loss and a soil N/P/K debit equal to the whole-field path.
- **Negative regression:** a dry 8% lot is not docked, and replay does not double-debit.

---

## CAN-02 - Zone harvest lot id has no year and collides on a repeat crop

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-zones.ts:1126`; `src/farmbench/engine/state/invariants.ts:1271`, `:1406`
- **Claim vs current source:** The lot id is `L-${fieldId}-${zoneId}-${cropId}` with no year. The invariant sweep rejects duplicate inventory ids (`invariants.ts:1271`, throws at `:1406`).
- **Why it matters:** A second canola crop on the same zone (year 3 after the interval, or an unsold prior lot) duplicates the id and can fail the second season.
- **Exact fix:** Add `yearIndex` (and a sequence if needed) to the id at `crop-zones.ts:1126`.
- **Positive regression:** canola harvested on Z-01 in year 0 and year 2 coexists; invariants pass.
- **Negative regression:** ids remain stable within a year so replay is idempotent.

---

## CAN-03 - Zone harvest stamps a grain test weight instead of the 50 lb/bu oilseed profile

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zones.ts:1092-1094`, `1132-1147`; `src/farmbench/core/units.ts:36`
- **Claim vs current source:** `harvestZone` defaults `testWeight` to `54 + 6 x quality` when the caller supplies none. Canola's oilseed profile is 50 lb/bu and is only consulted in `grainTestWeightBand` on the whole-field path (`crop-quality.ts:2720-2740`).
- **Why it matters:** A canola lot persists 54-60 lb/bu instead of ~50, skewing bin-capacity conversion and test-weight displays.
- **Exact fix:** Pass the oilseed-band test weight from `applyZoneDECommit`, or have `harvestZone` call `grainTestWeightBand`/`harvestTestWeightLbPerBu`.
- **Positive regression:** a zoned canola lot shows ~50 lb/bu.
- **Negative regression:** a grain crop on the same path keeps its grain band.

---

## CAN-04 - Canola pod-shatter loss is not applied on the zoned harvest path

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts:2070-2092` (`canolaShatterPct`); `src/farmbench/engine/crop-zone-commit.ts:488-497`
- **Claim vs current source:** `canolaShatterPct` is consumed only in the whole-field overlay (`crop-completion-harvest.ts:1123`). The zoned harvest does not compute it, so a delayed canola harvest loses no quantity or grade-ceiling on the default path.
- **Why it matters:** The defining small-seed harvest risk is silent on the default path.
- **Exact fix:** Compute `canolaShatterPct` from `daysDelayed`/wet nights inside `applyZoneDECommit` and apply it to the zone lot quantity/grade.
- **Positive regression:** a canola zone harvested 10 days late loses quantity and caps at US No. 2 when shatter >= 20%.
- **Negative regression:** an on-time harvest loses nothing.

---

## CAN-05 - No-catalog market fallback for canola is 1,800, not 1,050c/bu

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:323-326`
- **Claim vs current source:** `DEFAULT_PRICE_PROFILES.canola.basePriceCents` is 1,800 while the catalog is 1,050. Live runs override from the catalog (`scenario.ts:637-644`).
- **Why it matters:** Fallback/no-catalog paths quote canola ~71% high; live runs are unaffected.
- **Exact fix:** Set the fallback to 1,050 or derive fallbacks from the catalog.
- **Positive regression:** a fallback market quotes canola at 1,050.
- **Negative regression:** grain fallbacks are unchanged.

---

## CAN-06 - `siloHeatingRiskLots` has no production caller

- **Severity:** Low
- **Location:** `src/farmbench/engine/storage-logistics.ts:1048`
- **Claim vs current source:** The per-lot helper is exported but only `siloHeatingRisk` is called (`drying.ts:1372`, `market-system.ts:553`).
- **Why it matters:** A helper with no live caller is not an implemented loop; the list-level readout may be dead. The oilseed heating gate itself is still live, so impact is low.
- **Exact fix:** Call `siloHeatingRiskLots` from the Night storage pass or the storage readout, or delete it.
- **Positive regression:** the Night pass reports the same at-risk set the helper computes.
- **Negative regression:** no second heating penalty is applied.
