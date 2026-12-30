# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable (economic), partly supported (technical repeatability). No
fixed-seed 365-day run was executed in this pass, so no profitability claim is made. Source
arithmetic establishes only ceilings and structural defects.

## Technical support

| Item | Result | Evidence |
|---|---|---|
| 365-day tick / phase clock | pass — `runTick` advances 16 systems per phase | source-verified |
| Alfalfa stand survives the year boundary | pass — perennial branch in `advanceFieldCrop`; removed only when age ≥ 4 | source-verified |
| Second/third season stand age | pass — `standAgeYears` increments, `alfalfaStandAgeFactor` decays | source-verified |
| −8%/yr decay to 0.65 floor | partial — floor unreachable at age 4 (F-10) | source-verified |
| Four cuts per year | fail — 1,000 °C-day per cut and one-cut forage seam (F-02) | committed-artifact + source-verified |
| +2% rotation deal durable | pass — field history retains last 4 seasons (`field-history.ts`) | source-verified |
| Night settlement | pass — `createMarketSystem` runs `advanceStoredCropQuality`; `advanceForageNight` spoils/combusts | source-verified |
| Invariants after each tick | pass — `assertStateInvariants` (includes forage + harvest summary) | source-verified |
| NAV includes inventory | pass — `scoreFarmRun` sums `lot.valueCents` into inventory NAV | source-verified |
| Ledger posts once | pass — order-id-keyed postings; replay idempotent | source-verified |

## Paper gross vs realised revenue

- Catalog paper gross: 6 t/ac × 15,000¢/t = **90,000¢/ac** (~$900/ac at 100%) before costs.
- The harvest splits that into `expectedCutsPerYear = 4` → 1.5 t/ac per cut (22,500¢/ac per cut
  at full quality). With the F-02 cut schedule (~3 cuts in the establishment year, and 2–3
  thereafter), the annual realised ceiling is materially below 6 t/ac.
- Realised revenue is further reduced by:
  - grade (`US No. 2` −2%, `sample` −15%),
  - rain (`rainDamagePct` up to 25% quality, and zoned path never applies it — F-03),
  - moisture (grain-ladder `high moisture` −12% for >15.5% — F-05),
  - no-contract fallback ×0.8,
  - storage spoilage (`FORAGE_STORAGE`) and combustion loss,
  - the alternate `hay` loop at 18¢/kg (F-11).
- The catalog reference is not a profitability claim. Cost side (seed 17.5 lb/ac, lime, P/K,
  crop protection, fuel, baling, freight, insurance, custom work) was not re-probed.

## Guard paths and their safety

| Guard | Outcome |
|---|---|
| Late seeding past Jan day 250 | `FINAL_PLANTING_VOID_FACTOR = 0.7` voids insurance (whole-field); establishment `lateFactor` dead (F-06) |
| Rain on the windrow | forage seam downgrades; zoned graded harvest ignores it (F-03) |
| Wet baling ≥22% | forage seam hard-stops; graded `alfalfa` lot escapes (F-04) |
| Aged stand | removed at end of 4th crop year; no 0.65 floor reached (F-10) |
| Rejected lot | zero payable, disposal cost, no cash mint |
| Replay / duplicate sale | inventory consumed; idempotent completion keyed by order id |

## Economic verdict

**Not verifiable.** No fixed-seed dispatcher run was performed, so realised profit, cash flow
and break-even are unmeasured. The source establishes that the catalog's 6 t/ac × 15,000¢/t
reference is a paper ceiling that grade, rain, moisture, contract fallback, stand age and the
cut-count defect all reduce, and that the `alfalfa` and `hay` loops disagree on price basis.

## Repeatability verdict

Partially supported: the same alarm-free replay path exists, the stand persists and ages, and
rotation history is retained; but a four-cut season cannot be produced and the 0.65 floor is
unreachable, so "repeat with a second and third season" proves stand persistence but not the
published four-cut/decay contract.
