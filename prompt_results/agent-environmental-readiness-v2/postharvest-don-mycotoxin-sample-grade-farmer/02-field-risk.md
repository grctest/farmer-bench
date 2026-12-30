# Stage 2 — Field risk

## Scope

Does a head-blight-timing adjustment from the growing season persist onto the
harvested lot?

## What the design docs promise

- `lat.md/precision-agronomy.md#Pest pressure` — `fusarium_head_blight` is the
  wheat/barley head-blight profile (base 5 °C, upper 30 °C, 400 GDD, 15 h leaf
  wetness, susceptible at `flowering`); `donAdjustedMycotoxinRisk` is the single
  DON-composition authority and is invoked inside `mycotoxinRiskIndex` when the lot
  carries `donRiskPct`; "a cool dry bin cannot hide a head-blight risk".
- `lat.md/crops.md#Yield and harvest` — harvest grade and moisture come from
  `harvestGrade`, and the lot is created by `harvestToInventory`.
- `lat.md/crop-operations.md#Hauling and storage` — hauling carries the harvest
  report, wet-holding hours and drying-fee provenance onto the received lot.

## What the code does (source-verified)

- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`:
  - Reads `stand.infectionPressure` and `stand.leafWetnessHours`; `wetnessShare =
    min(1, leafWetnessHours / 15)`; `diseasePressure = infectionPressure × wetnessShare`
    (lines ~1200–1220).
  - Calls `fusariumTimingAdjustment` (`src/farmbench/engine/crop-quality.ts:2190`):
    unsprayed ≥ 0.5 pressure → `valueFactor 0.55–0.7`, grade `sample`; ≥ 0.25 →
    `US No. 3`; sprayed → `US No. 1`/`US No. 2`.
  - `donRiskPct = Math.round(diseasePressure * 100)` is stamped **only when
    `crop.id === 'barley'`** (`crop-completion-harvest.ts:1226–1228`); the lot carries
    `donRiskPct` when set (line 1523).
- `src/farmbench/engine/crop-zone-commit.ts` (`settleZonedHarvest`) stamps
  `donRiskPct = diseasePressure > 0 ? Math.round(diseasePressure * 100) : undefined`
  for **both `winter_wheat` and `barley`** (line 615).
- `src/farmbench/engine/crop-haul.ts:618` copies `donRiskPct` onto the hauled
  elevator lot, so the field risk survives hauling.
- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` composes it as
  `donAdjustedMycotoxinRisk(storageIndex, donRiskPct)` (a floor, never an inflator).

## Runtime evidence (runtime-probed)

`probes/probe-field-risk.seed1.out` (seed 1, harvest clock day 280; heavy stand
`infectionPressure 0.75`, `leafWetnessHours 30` → expected pressure 0.75; low stand
0.1 / 5 h → 0.033):

| Crop / path | Heavy `donRiskPct` | Grade | Low `donRiskPct` | Grade |
|---|---|---|---|---|
| winter_wheat whole-field | **absent (`null`)** | `sample` | absent | `high moisture` |
| winter_wheat zoned | 75 | `sample` | 3 | null |
| barley whole-field | 75 | `sample` (`fusariumRejected: true`) | 3 | `feed` |
| barley zoned | 75 | `sample` (`fusariumRejected: true`) | 3 | `feed` |

- **Works:** the head-blight timing adjustment is computed and reaches the lot's
  grade on every path; barley stamps `donRiskPct` on both whole-field and zoned
  settlements, and a cool dry barley lot with `donRiskPct 75` still grades `sample`
  through `effectiveGradeForLot` (probe `persistence.coolDryBarleyWithDon`).
- **Broken:** whole-field `winter_wheat` does not stamp `donRiskPct` at all. The
  heavy stand still reaches `grade: 'sample'` at harvest, so an immediate sale is
  still graded sample — but the field DON floor is lost from the lot. Any later path
  that reads persisted quality (a re-grade, a blend, a stored-lot check, or the sales
  readout's `donRiskPct` field) cannot see the head-blight risk. The zoned and
  whole-field paths also disagree on the same stand (probe `parity`).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **live for barley and all zoned crops; whole-field winter wheat loses the
  DON stamp** (F-05)
