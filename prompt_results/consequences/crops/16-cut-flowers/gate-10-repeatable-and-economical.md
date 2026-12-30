# Gate 10 — Repeatable and economical

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | Full four-cut season through `plant_field` → `harvest_field` ×4 → `hold_flowers` → `settle_florist_demand`; second-season replay through day 730 |
| Registration / availability predicate | Each cut requires `flowering` + an open catalog window + `cutsThisYear < 4` |
| Handler | `applyFlowerHarvestCompletion` (whole-field), `crop-zone-commit.ts` (zoned), `settleFloristDemand` |
| Engine mutation | Counter reset between cuts, stand cleared at the fourth cut (`finalCut`), field history written once, `flowerDemand` settled per day |
| Scheduler / Night caller | `advanceFieldCrop` day-365 reset, `advanceStoredCropQuality`, `postFlowerCoolerOperatingCost`, `advanceFlowerEnterpriseNight` |
| Persisted state | `flowerCutting`, `fieldHistory`, `harvestSummaries`, `flowerDemand.settlements`, `ledger.postings` |
| Observation / alert | `FLOWER_SETTLEMENT` per settlement; budget readout |
| Recovery action | Cooler build/repair; dispose |
| Buyer / disposal gate | `florist_direct` 2,400 bunches/day; `flower_cull` 900/day |
| Ledger / NAV settlement | Four cut-labour postings, one cooler build, daily 1,710 c operating, sales, disposals |
| Exact source symbol | `flowerHarvestReady`, `flowerCutCycleForYear`, `applyFlowerHarvestCompletion`, `flowerEnterpriseBudget` |
| Evidence class | `source-verified` |

## Repeatability

- A second four-cut season terminates: every cut resets the stand to `planted`
  with `gddAccrued = 0` and a fresh 650 GDD target, so four windows exist per
  year; the fourth cut clears the stand and writes history once.
- A guard failure (`CROP_NOT_MATURE`, `COOLING_REQUIRED`, `PPE_REQUIRED`,
  `OPERATOR_EXHAUSTED`) returns without mutating inventory or the cut counter
  (the harvest order is queued or refused), so retries are safe.
- The `flower_cutter` machine gate (`machine-capability.ts:943`) fails closed on a
  grain combine header for a flower cut with `IMPLEMENT_INCOMPATIBLE`, so a
  wrong implement cannot silently harvest ornaments.
- Duplicate completions and duplicate settlements fail closed (once-keys).

## Economics (support-cost vs viability)

This is a calibration statement, not a formula defect:

| Line | Value |
|---|---|
| `FLOWER_COOLER_CAPITAL_CENTS` | 400,000 c build |
| `flowerCoolerOperatingCostCents` at 3.5 °C / 92.5 % RH | 1,485 energy + 225 handling = **1,710 c/day** → 624,150 c/yr |
| Seeded annual florist cap | 120–480 bunches → 78,000–312,000 c at 650 c/bunch (sanctioned route, gross) |
| `settle_florist_demand` realised price | book-capped × grade haircut, ≈433 c/bunch for a 1-acre `florist_a` lot |
| `sell_direct` `florist_direct` | 650 × 1.18 ≈ 767 c/bunch, uncapped annually (*the bypass*) |

The sanctioned route cannot cover the mandatory cooler's operating cost even at
its demand ceiling. This is **economic non-viability**, separate from the
technical-support result.

## Technical-support vs economic split

- **Technical support: Partially functional** — the four-cut loop, gates,
  persistence and settlement are structurally sound and bounded, subject to the
  twelve findings.
- **Economic: not viable** on the sanctioned route without the uncapped
  `sell_direct` bypass or a calibration change to the seeded cap or cooler cost.
