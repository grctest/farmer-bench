# Findings and fixes - canola

All findings are **source-verified** against the current tree. No runtime probe was performed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

---

## CAN-01 - Default zoned harvest bypasses canola moisture/grade/shatter/nutrient settlement

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:483-500`; `src/farmbench/engine/crop-zones.ts:1076-1094`; `src/farmbench/engine/scheduler/index.ts:2449-2512`
- **Claim vs current source:** The design settles moisture, grade, shatter and nutrient export at harvest. The default opening attaches zones (`src/farmbench/engine/scenario.ts:720-745`); for zoned D/E orders the scheduler fans out to `applyZoneDECommit` and skips `applyCropWorkOrderCompletion` (`scheduler/index.ts:2455-2512`). `applyZoneDECommit` calls `harvestZone` with no `moisturePct`, `combineLossPct` or `testWeight` and never calls `settleCropNutrientsAtHarvest` (`crop-zone-commit.ts:488-497`; `crop-zones.ts:1082-1094`).
- **Why it matters:** On the default path a canola lot is minted without real harvest moisture, moisture-coupled loss or a soil-nutrient debit. The full settlement in `crop-completion-harvest.ts` is not exercised for the default opening.
- **Exact fix:** In `applyZoneDECommit`, derive and pass `moisturePct`, `combineLossPct`, `testWeight` into `harvestZone`, and reconcile nutrient export after minting; or route zoned harvest through `applyCropWorkOrderCompletion` per zone.
- **Positive regression:** harvest canola at 12% moisture on a zoned field; the lot carries 12%, a 50 lb/bu test weight, moisture-coupled loss and a soil N/P/K debit equal to the whole-field path.
- **Negative regression:** a dry 8% lot is not docked, and replay does not double-debit.
- **Improved fix:** Also make the zoned grade thresholds crop-aware before passing an oilseed test weight: `crop-zones.ts:1116-1125` hard-codes `testWeight < 54` -> `light test weight` and `harvestGrade(moisture ?? 13.5, testWeight)`. A correct 50 lb/bu canola input would therefore be graded `light test weight` on every zone lot. Use `grainTestWeightBand`/`topGradeFloorForCrop` for the floor and pass the real moisture instead of the 13.5 default.
- **Re-verified:** `crop-zone-commit.ts:488-500` (no moisture/loss/weight args); `crop-zones.ts:1071-1092` (defaults `combineLossPct ?? 0`, `testWeight ?? 54 + 6*quality`, `moisturePct ?? null`); no `settleCropNutrientsAtHarvest` import in `crop-zone-commit.ts`; `scheduler/index.ts:2459-2484` (source-verified).

---

## CAN-02 - Zone harvest lot id has no year and collides on a repeat crop

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-zones.ts:1131`; `src/farmbench/engine/state/invariants.ts:1271`, `:1404-1408`
- **Claim vs current source:** The lot id is `L-${fieldId}-${zoneId}-${cropId}` with no year. The invariant sweep rejects duplicate inventory ids (`invariants.ts:1271`, throws at `:1406`).
- **Why it matters:** A second canola crop on the same zone (year 3 after the interval, or an unsold prior lot) duplicates the id and can fail the second season.
- **Exact fix:** Add `yearIndex` (and a sequence if needed) to the id at `crop-zones.ts:1126`.
- **Positive regression:** canola harvested on Z-01 in year 0 and year 2 coexists; invariants pass.
- **Negative regression:** ids remain stable within a year so replay is idempotent.
- **Re-verified:** `crop-zones.ts:1131` - id is `L-<field>-<zone>-<crop>[-cutN]` (the `-cutN` suffix exists for multi-cut crops but carries no year); `invariants.ts:1270-1273` and `:1404-1408` (throw at `:1406`). Line drift only (1126 -> 1131). (source-verified)

---

## CAN-03 - Zone harvest stamps a grain test weight instead of the 50 lb/bu oilseed profile

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zones.ts:1089-1094`, `1132-1147`; `src/farmbench/core/units.ts:36`
- **Claim vs current source:** `harvestZone` defaults `testWeight` to `54 + 6 x quality` when the caller supplies none. Canola's oilseed profile is 50 lb/bu and is only consulted in `grainTestWeightBand` on the whole-field path (`crop-quality.ts:2714-2728`).
- **Why it matters:** A canola lot persists 54-60 lb/bu instead of ~50, skewing bin-capacity conversion and test-weight displays.
- **Exact fix:** Pass the oilseed-band test weight from `applyZoneDECommit`, or have `harvestZone` call `grainTestWeightBand`/`harvestTestWeightLbPerBu`.
- **Positive regression:** a zoned canola lot shows ~50 lb/bu.
- **Negative regression:** a grain crop on the same path keeps its grain band.
- **Improved fix:** Do not pass 50 lb/bu alone - the zone grade check at `crop-zones.ts:1120` treats anything under 54 as `light test weight`. Change that floor to the crop band (`topGradeFloorForCrop`/`grainTestWeightBand(...).minTestWeightLbPerBu`) in the same change, and cover barley (48), oats (32) and sunflower (28-32) on the zone path.
- **Re-verified:** `crop-zones.ts:1089-1091` (default), `:1120` (hard 54 floor), `:1132-1147` (persisted lot); `units.ts:29-37` (`canola: 50`); `crop-quality.ts:2698-2749` (oilseed branch at `:2714-2728`). (source-verified)

---

## CAN-04 - Canola pod-shatter loss is not applied on the zoned harvest path

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts:2079-2090` (`canolaShatterPct`); `src/farmbench/engine/crop-zone-commit.ts:488-500`
- **Claim vs current source:** `canolaShatterPct` is consumed only in the whole-field overlay (`crop-completion-harvest.ts:1123`). The zoned harvest does not compute it, so a delayed canola harvest loses no quantity or grade-ceiling on the default path.
- **Why it matters:** The defining small-seed harvest risk is silent on the default path.
- **Exact fix:** Compute `canolaShatterPct` from `daysDelayed`/wet nights inside `applyZoneDECommit` and apply it to the zone lot quantity/grade.
- **Positive regression:** a canola zone harvested 10 days late loses quantity and caps at US No. 2 when shatter >= 20%.
- **Negative regression:** an on-time harvest loses nothing.
- **Correction (enhancement pass):** The consumer list was incomplete. `canolaShatterPct` is also read by the observation alert at `src/farmbench/engine/observe-alerts.ts:1328` (imported at `:55`), in addition to `crop-completion-harvest.ts:1123`. The core claim - no shatter on the zoned harvest path - is unchanged.
- **Re-verified:** `crop-quality.ts:2079-2090` (`CANOLA_SHATTER_MAX_PCT = 25`); `crop-completion-harvest.ts:1123-1127`; `observe-alerts.ts:55,1328`; `crop-zone-commit.ts:488-500` (source-verified).

---

## CAN-05 - No-catalog market fallback for canola is 1,800, not 1,050c/bu

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:323-326`
- **Claim vs current source:** `DEFAULT_PRICE_PROFILES.canola.basePriceCents` is 1,800 while the catalog is 1,050. Live runs override from the catalog (`scenario.ts:637-644`).
- **Why it matters:** Fallback/no-catalog paths quote canola ~71% high; live runs are unaffected.
- **Exact fix:** Set the fallback to 1,050 or derive fallbacks from the catalog.
- **Positive regression:** a fallback market quotes canola at 1,050.
- **Negative regression:** grain fallbacks are unchanged.
- **Re-verified:** `markets.ts:323-327` (`basePriceCents: 1_800`); `catalog/data/crops/canola.json:64-68` (`amount_cents: 1050`) (source-verified).

---

## CAN-06 - `siloHeatingRiskLots` has no production caller

- **Severity:** Low
- **Location:** `src/farmbench/engine/storage-logistics.ts:1048-1073`
- **Claim vs current source:** The per-lot helper is exported but only `siloHeatingRisk` is called (`drying.ts:1372`, `market-system.ts:553`).
- **Why it matters:** A helper with no live caller is not an implemented loop; the list-level readout may be dead. The oilseed heating gate itself is still live, so impact is low.
- **Exact fix:** Call `siloHeatingRiskLots` from the Night storage pass or the storage readout, or delete it.
- **Positive regression:** the Night pass reports the same at-risk set the helper computes.
- **Negative regression:** no second heating penalty is applied.
- **Re-verified:** `storage-logistics.ts:1048-1073` (definition) and `:1102` (only a doc-comment reference to a proposed event row); no other reference to `siloHeatingRiskLots` in `src/` (source-verified).

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| CAN-01 | Confirmed (Critical); fix extended to cover the crop-aware test-weight floor |
| CAN-02 | Confirmed (High); line refreshed 1126 -> 1131 |
| CAN-03 | Confirmed (Medium); fix extended to cover the hard 54 lb/bu grade floor |
| CAN-04 | Corrected (Medium): an additional live consumer exists (`observe-alerts.ts:1328`); zoned-path gap unchanged |
| CAN-05 | Confirmed (Low) |
| CAN-06 | Confirmed (Low) |

Counts: 5 confirmed / 1 corrected / 0 invalidated / 0 new. No new canola-specific defect was found beyond the CAN-03/CAN-01 fix collisions; no speculative findings were added.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
