# Consequence audit — ornamental sunflower cut stems (`sunflower_flowers`)

Source-first consequence audit for `prompts/consequences/crops/17-ornamental-sunflower.md`.
Re-derived on 2026-12-29 from current `src/` and `lat.md/` truth. Runtime behaviour was **not
re-probed** — no fixed-seed public-dispatcher probe was authorized for this run.

## Scope

`sunflower_flowers` only, with its direct couplings (hired hive, flower cooler, cut crew,
florist/cull buyers, Sclerotinia rotation group). Oilseed `sunflower` is referenced only to prove
that no bunch lot leaks into bushel, test-weight, self-heating, crush or insurance paths.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2` and `3` for repeatability claims) |
| Ruleset | `standard` |
| Opening scenario | default annual opening (no scenario override) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days for year-boundary claims) |
| Realism seam | `realism_v1` for zone, weather and pollination seams |
| Runtime probe | not run — no operator authorization for a fixed-seed dispatcher probe |

## Catalog identity (committed-artifact)

`src/farmbench/catalog/data/crops/sunflower_flowers.json` declares `category: flowers`,
`stand_life_years: 1`, `cutting.expected_cuts_per_year: 3` with three July/August/September 5–25
windows at `maturity_stage: flowering`, per-cut GDD 720 at base 6.7 °C / upper 38 °C, planting
May 1 – June 15 (optimal May 10–30), 18,000 seeds/ac, `typical_final_stand_fraction: 0.86`,
5,400 bunch/ac yield ceiling, 95 lb N/ac reference, 900 c/bunch, `water_sensitivity_peak: flowering`,
`pollination_effect: fs25_boosted`, `flags: [row_crop, pollination_dependent, ornamental]`.
All provenance rows are `estimate`/`low` — provisional, not calibrated buyer quotes.
`src/farmbench/catalog/schemas.ts#CROP_IDS` (line 61) contains the id and
`#FLOWER_CROP_IDS` (line 69) is exactly `['cut_flowers','sunflower_flowers']`.

## Overall verdict

**Partially functional** (technical support), **Not verifiable** (economic result).

- **Technical support: Partially functional.** The core consequence seams have live callers:
  cut-window readiness gate (`flowerCutWindowAllows`/`flowerHarvestReady`), per-cut 720 °C·d
  phenology, persisted cut counter and yearly renewal, cold-chain gate (`COOLING_REQUIRED` /
  `COOLER_FULL`), nightly vase-life decay (`advanceFlowerQuality`), bunch-only sale guards
  (`bushelOnlyLotBlock`), seeded florist settlement, paid cull disposal, Sclerotinia host-group
  membership, frost hardiness row, and a provisional flag. Twelve source-verified gaps remain
  (F-01…F-12); material ones: the **heat-grade channel is dead** (F-01), **florist demand cap is
  per crop-year not daily** (F-02), **pollination loss reaches yield only, never grade** (F-03),
  **in-season Sclerotinia settlement excludes the flower crop** (F-04), **no rotation-interval row**
  (F-05), **stand damage fields survive non-final cuts** (F-06), the **annual stand is not cleared at
  the year boundary** (F-07), the **`florist_direct` channel bypasses the seeded demand cap** (F-08),
  **partial florist settlement culls the unsold remainder** (F-09).
- **Economic result: Not verifiable.** No fixed-seed dispatcher probe was authorized; realised
  bunches, cash, labour, cooler energy and NAV are source-derived projections only.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Read in current `src/` at the named file/symbol | All engine, tool and alert claims |
| `committed-artifact` | Catalog JSON, schema or manifest content | Crop identity, windows, prices, channels |
| `runtime-probed` | Fixed-seed public-dispatcher probe | **none** (not authorized) |
| `historical` | Prior `prompt_results/` / old prompt text | Prior-audit status only (§Resolved since prior audit) |

## Per-entity coverage verdict (all four sub-entities)

| Entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop `sunflower_flowers` | Yes — GDD/heat/frost/water/disease change stand | Yes — delayed-day −4, heat yield factor by `floweringHeatYieldFactor` | Yes — hive, sclerotinia host group, adjacent fields | Yes — stand + field history | Partial — heat/frost/water alerts; no cut-window close (F-10) | Yes — hive, irrigate, N, reseed | Yes — bunch-only channels | Yes — via cut labour + sale |
| Stand `sunflower_flowers` on a field | Yes — cut counter/stage reset | Yes — per-cut 720 °C·d lag; damage carries across cuts (F-06) | Yes — crew shift cap, cooler gate | Partial — counter renews each crop-year; annual stand not cleared (F-07) | Partial — `flowerCutting` in field view; no cut-window alert | Yes — replant, next window | Yes — readiness gate | Yes — harvest summary |
| Bunch lot `sunflower_flowers:<grade>` | Yes — grade/vase life stamped | Yes — `advanceFlowerQuality` nightly, monotone | Yes — cooler capacity blocks later lots | Yes — decay survives ticks/rollover; `storedYearIndex/Day` | Partial — expiry notice only within 2 days | Yes — re-cool, cooler build/repair | Yes — `persistedFlowerSaleGrade` | Yes — one cash posting |
| Rotation / florist outlet | Yes — demand cap headroom (per year) | Yes — rotation history | Yes — shared `sclerotinia` host group | Yes — settlements keyed year/crop/day | Partial — head-rot alert excludes flowers (F-04/F-10) | Yes — spray not wired for flowers (F-04) | Yes — cap and grade gate; direct channel bypass (F-08) | Yes — once per crop/year/day |

## Report contents

- [verification.md](verification.md) — source anchors, replay/year-boundary assertions, non-reprobe statement
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact fixes, regression pairs, resolved-prior-audit section
- [causal-chain-matrix.md](causal-chain-matrix.md) — scenario matrix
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

## Coverage caveats

- No runtime probe was authorized; every "runtime" claim is a source-derived path assertion.
- `FINAL_PLANTING_DAYS` has no `sunflower_flowers` row (only oilseed `sunflower: 165`), so
  `finalPlantingCoverage` reports `no_deadline_priced` and `plantingWindowDeadlines` is skipped;
  the catalog May 1 – June 15 planting window is still enforced (as a warning + `plantingDateYieldFactor`
  penalty) at plant time.
- `greenhouse-climate.ts` has no live field caller for `sunflower_flowers`; field wetness reaches the
  flower through `stand.infectionPressure`.
- Sclerotinia settlement/head-rot alert excludes `sunflower_flowers` (F-04/F-10); the rotation
  pressure term and disease-pressure writer do include it.
- The annual stand is never cleared at the crop-year boundary (F-07); this is the main persistence
  caveat for a 730-day claim.
