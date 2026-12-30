# Consequence audit — annual cut flowers (`cut_flowers`)

Re-derived on 2026-12-29 from the current tree for
`prompts/consequences/crops/16-cut-flowers.md`. Every claim below was re-read
from `src/` and the shipped catalogs in this pass; the prior contents of this
folder were treated only as historical leads.

## Scope

`cut_flowers` only (annual, repeat-cut, `stand_life_years: 1`, 45,000 seeds/ac,
650 °C·d per cut, planting run days 32–81 / Jan DOY 91–140, four June–September
cut windows at run days 92–111, 122–141, 153–172, 184–203, bunch sale unit,
`florist_a/b/c/cull` grading, `flower_cooler` cold chain). Adjoining systems are
audited only as the capacity or buyer path for this crop: pollination/hives, the
shared flower cooler, the cut crew, `rotationPathogenPressure`, frost hardiness,
and the florist/cull buyer outlets. Oilseed `sunflower` and `sunflower_flowers`
are used only as rotation and parity references.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | default opening farm |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary / stand carry-over |
| Realism seam | `realism_v1` recorded for zone/weather seams |

**Runtime probes were not run.** The prompt permits a fixed-seed public
dispatcher probe only with explicit operator authorization; none was supplied,
and tests, lint, typecheck, `lat check`, full checks and live providers were not
executed. All results below are static.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Read directly in current `src/` (function bodies, callers, constants). Used for every causal claim. |
| `committed-artifact` | Shipped catalog JSON (`cut_flowers.json`, `grain-handling.json`, `markets.json`). |
| `runtime-probed` | **None.** No probe was authorized. |
| `historical` | Prior contents of this folder, used only as leads and for the "Resolved since prior audit" ledger. |

## Overall verdict

**Partially functional.**

### Technical-support result — Partially functional

A real, registered path exists from `plant_field` through `harvest_field`
(whole-field and zoned fan-out), `manage_storage action=hold_flowers`,
`settle_florist_demand`, `sell_direct`, `disposeFlowerLot` and
`get_flower_enterprise_budget`. Readiness gates are shared between booking, zoned
fan-out and completion (`flowerStandHarvestReady` → `flowerHarvestReady`); the
persisted cut counter, grade ladder, vase-life decay, cooler gates and
demand-headroom settlement are all wired to live callers. Pollination, water
stress, nitrogen sufficiency, flowering heat, rotation pathogen pressure and
frost hardiness all reach persisted stand state through live callers.

Twelve source-verified seams still break the promised consequence model; the
five that matter most:

1. A whole-field (zone-less) flower lot is stamped with the cooler setpoints at
   harvest although it is never placed in the cooler, so `advanceStoredCropQuality`
   infers `holdingMode: 'cooler'` and an unrefrigerated lot decays at 1 vase-day
   per night instead of 4.75 (F-01).
2. The zoned harvest commit deliberately skips `settleZonedHarvest` for flower
   crops, so zoned cuts debit **no** soil N/P/K export and hard-code
   `daysDelayed: 0`, removing the delayed-cut grade penalty on the default path
   (F-02).
3. `sell_direct` on `florist_direct` (2,400 bunches/day, +18 %) does not consult
   `flowerDemandHeadroom`, so the seeded annual demand cap (120–480 bunches) is
   optional, and the same lot prices ~77 % higher than through
   `settle_florist_demand` (F-03, F-04).
4. No in-season sclerotinia profile and no humid-hold mould seam apply to
   `cut_flowers`, so the contamination failure class has no persisted mutation
   (F-05); the `floweringHotDays` grade term in `flowerHarvestGrade` is dead
   because the only caller never passes it (F-06).
5. Not observable / not enforced: cut windows and the 325-GDD flowering entry
   are unpublished and `gddToNextCut` is 650-based (F-07); provisional frost
   hardiness is never disclosed (F-08); the `flower_cutter` worker specialty is
   defined but not enforced (F-09); an annual flower stand survives a year
   boundary with a reset cut counter and re-books four cuts of NAV (F-10).

### Economic result — not viable through the sanctioned florist route

- The cooler is mandatory to harvest (`flowerCoolingGate` queues the order and
  `COOLING_REQUIRED` blocks `hold_flowers` and `sell_direct`). Its published
  operating cost at 3.5 °C / 92.5 % RH is
  `flowerCoolerOperatingCostCents` = 1,485 + 225 = **1,710 c/day = 624,150 c/yr**
  (`FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY` 900, `..._HANDLING_...` 200), before
  the 400,000 c build (`FLOWER_COOLER_CAPITAL_CENTS`).
- The seeded annual florist cap (`floristDemandCapBunches`, 120–480 bunches/yr)
  tops out at 480 × 650 c = **312,000 c** gross at the base quote, and
  `settleFloristDemand` prices off the labour-discounted lot book value
  (`flowerCutHoursValueFactor`, 0.667 at 1 acre, 0.5 at 2+ acres) with no
  `florist_direct` premium. The sanctioned route cannot cover the cooler's
  operating cost even at its ceiling.
- `sell_direct channel=florist_direct` (2,400 bunches/day, +18 %) is the only
  route that reaches volume, and it is exactly the route that ignores the annual
  demand cap (F-03).

## Coverage caveats

- No runtime evidence exists for hash/persistence claims; layer-1 state
  assertions are derived from the persisted field shapes named in the code.
- `realism_v1` grid/zone seams were read, not executed. Zones are enabled in
  `standard`, so the zoned findings are live-path findings; whole-field findings
  apply to zone-less fields and to direct whole-field harvests.
- `lat.md` statements were checked against source. Two doc statements do not
  match the live call graph and are recorded as findings: the no-cooler fallback
  for unstamped lots (`flowers.md` storage paragraph, F-01) and the
  `FLOWERING_HEAT_RULES` band inside `flowerHarvestGrade` (F-06).
- `prior/` and `probes/` (absent in this workspace) were not touched.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
