# Flower cut window, harvest grade and warm-hold decay

## Scope

`flowerHarvestGrade` must fix grade at harvest from persisted stand health; a later
relabel cannot upgrade it. `advanceFlowerQuality` must monotonically reduce vase life
and trigger the contracted downgrade at every outlet.

## Design references

- `lat.md/flowers.md#Quality, storage, and postharvest` — grade ladder, vase-life
  decay, cooler fallback and the "no caller relabel" contract.
- `lat.md/flowers.md#Repeat-cut lifecycle` — cut windows and cut-cycle readiness.
- `lat.md/marketing-channels.md#Unit-aware crop sale routing` — bunch-only unit gate
  and outlet routing.

## Source reality

| Symbol | Source | Wiring |
|---|---|---|
| `flowerHarvestGrade` | `src/farmbench/engine/flower-quality.ts` | Called by `evaluateFlowerQuality`; stamped at harvest through `harvestQualityOverlay` (`crop-quality.ts`) from persisted stand quality, infection, hail, frost, water stress, delayed days and flowering heat days. |
| `evaluateFlowerQuality` | `src/farmbench/engine/flower-quality.ts` | Produces the immutable snapshot (`grade`, turgor, stem, blooms, damage, initial/remaining vase life) written onto the lot's `storageQuality.flowerQuality`. |
| `advanceFlowerQuality` | `src/farmbench/engine/flower-quality.ts` | Called by `advanceStoredCropQuality` on Night (agronomy system) with live cooler setpoints; monotonic grade index and vase-life decrement. |
| `FLOWER_GRADES` | `src/farmbench/engine/flower-contract.ts` | Ordered ladder `florist_a → florist_b → florist_c → cull`. |
| `persistedFlowerSaleGrade` | `src/farmbench/engine/flower-quality.ts` | Worst-of stamped label and decayed snapshot; used by direct, specialty, community, value-added and observation outlets. |
| `flowerCutWindowAllows` / `flowerHarvestReady` | `src/farmbench/engine/flower-contract.ts` | Enforced at booking (`registry-work-order-harvest.ts`) and re-checked at completion (`crop-completion.ts`). |
| `GRADE_DISCOUNTS` | `src/farmbench/engine/grade-discounts.ts` | florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65. |

## Runtime observations (seed `1`)

### Cut window and harvest grade

- `cut_flowers` catalog windows: Jun 1–20, Jul 1–20, Aug 1–20, Sep 1–20.
  `flowerCutWindowAllows(180, windows) === false` (Jun 29 gap),
  `flowerCutWindowAllows(20, windows) === false`.
- Booking outside the window returns `CROP_NOT_MATURE` (same path is reused by zoned
  fan-out), and completion throws
  `harvest work order ... is outside the flower cut window or the cycle is exhausted`.
- `flowerHarvestGrade`: healthy → `florist_a`; `delayedDays: 12` → `florist_c`;
  damaged stand → `cull`.
- `evaluateFlowerQuality({cropId: 'cut_flowers', cumulativeQuality: 1})` →
  `grade: 'florist_a', initialVaseLifeDays: 8`.

### Relabel attempts

- `persistedFlowerSaleGrade({ grade: 'florist_a', storageQuality: { flowerQuality:
  { grade: 'florist_c' } } })` → `florist_c` (worst label wins).
- With a built `flower_cooler`, `sell_direct` on `florist_direct` for that relabeled lot
  returned `OK` at `grade: 'florist_c'`, `priceCentsPerUnit: 553`, `revenueCents:
  110,600` for 200 bunches — not the stamped `florist_a` price.
- A `cull` snapshot on `florist_direct`: `UNACCEPTED_GRADE` with forced disposal
  (200 bunches removed, 5,000 c cost). Selling the same lot on the `flower_cull`
  channel: `OK`, `priceCentsPerUnit: 159`, `revenueCents: 31,800`.
- Without a serviceable cooler, `sell_direct` refuses with `COOLING_REQUIRED` for an
  otherwise sellable lot, and a flower lot held in a non-bunch structure is graded
  `cull` by `flowerLotHoldingFailed`. `sell_spot` refuses bunches with `NON_BUSHEL_LOT`.

### Warm-hold decay

- `advanceFlowerQuality` at `holdingMode: 'no_cooler'` (24 °C / 55% RH):
  day 1 `florist_b` (vase 3.3 d), day 2 `cull` (vase 0), days 3–8 `cull` (0). Grade
  index never moves up and vase life never increases (`monotonic: true`).
- `holdingMode: 'cooler'` at 4 °C / 90% RH: day 1 `florist_a` (vase 7), day 3
  `florist_b` (5), day 6 `florist_c` (2), day 8 `cull` (0) — same monotonic ladder.
- `advanceStoredCropQuality` with the built cooler (3.5 °C / 92.5% RH) over three Nights:
  vase 8 → 7 → 6 → 5, grade `florist_a` → `florist_b` on night 3, and the lot write-down
  is applied (quantity 800 → 792, value 400,000 → 396,000 c, `storageLossPct` 1%).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **enforced** — cut window gates both booking and completion; harvest grade
  is persisted from stand health and cannot be upgraded by a later label or snapshot;
  warm-hold decay is monotonic and reduces quantity and value on Night, and every
  flower outlet reads the persisted grade.
- Findings: none affecting value (adjacent test drift noted as F-02).
