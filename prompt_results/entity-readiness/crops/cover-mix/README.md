# Cover-crop mix (`cover_mix`) — FarmBench individual-entity audit

**Entity:** the `cover_mix` field crop ("Cover crop mixes (crimson clover / rye / radish)").
**Audit date:** 2026-12-29
**Horizon / seed:** fixed-seed 365-day season; seed, ruleset and opening scenario recorded per evidence. No runtime probe was run (operator authorization not given). All runtime behaviour is marked **not re-probed**.

## Implementation status — 2026-01-01

**All 13 findings (F1–F13) and the adjacent stage gaps are implemented and verified.**
The sections below are the original pre-fix audit snapshot kept for traceability.

- The zoned termination route now posts the biomass-gated 5,000 ¢/ac soil-service credit
  and the biomass-scaled nitrogen credit (`engine/cover-mix-credit.ts`,
  `engine/crop-operations.ts`, `engine/crop-zone-commit.ts`).
- The service credit is gated by biomass: a failed/zero-biomass stand pays nothing and a
  thin stand is paid proportionally less (floor 0.25).
- The `plant_intercrop` `cover_mix` companion grows from thermal time, writes the
  rotation history row and posts the same service credit.
- `plant_field interseed=true` now delegates to the companion seam and requires a host
  crop; `plant_field` prices the blend at the catalog `seed_cost_cents_ac`.
- Zoned `cover_mix` is observable (`get_field_status` zone rows) and alerts for spring
  termination; the crop guide publishes the cover stage ladder and species components.
- `cover_mix` has a `WATER_STRESS_KY` entry; zoned harvest refuses `UNPRICED_CROP`; the
  `residueFate` removal seam is wired through `terminate_crop`; the zone fallback
  constants match the catalog; `serviceCreditPostedYearIndex` and cover history credits
  are validated by state invariants.

Verification: `tests/unit/entity-readiness/crops-cover-mix-implementation.test.ts`
(23 tests) plus the refreshed `crops-cover-mix.test.ts` (30 tests). See
[findings-and-fixes.md](./findings-and-fixes.md#implementation-status) for the per-finding
files, symbols and test evidence, and [verification.md](./verification.md) for the exact
commands run.

The original audit verdict below is retained as the pre-fix record.

## Overall verdict

**Partially functional.** (pre-fix audit snapshot — superseded by the implementation status above)

- **Technical support: partial.** The catalog identity, planting window, biomass-driven staging, termination work-order path, N credit and ledger-backed soil-service credit are real and reachable source-verified code. However the default (zoned) opening scenario terminates cover mixes through a zone commit that never posts the 5,000 ¢/ac soil-service credit and uses a flat, non-biomass N credit; and the service credit is not gated by biomass at all, so a failed stand still pays. The interseed seam (`plant_intercrop` `cover_mix`) has no growth curve and no service credit.
- **Economic viability: not established.** The crop has no sale revenue by design (null base price, `cover_crop` handling class), so the whole economic loop is the one-time 5,000 ¢/ac service credit plus the 38 lb/ac N credit and rotation/weed effects. Because the credit is skipped on the zoned path, varies by route, is not biomass-gated, and `plant_field` charges 0 seed cost when no seed inventory exists, measured profitability is route-dependent and not a validated economic loop.

No entity-level 365-day run was re-executed; see [verification.md](./verification.md).

## Evidence classes used

- **source-verified** — read directly in current `src/farmbench/**` source.
- **source-derived** — arithmetic/impossibility proven from source (never runtime success).
- **committed-artifact** — previously committed report/artifact, not proof of current behaviour.
- **historical** — prior audit language kept only for traceability.
- **runtime-probed** — none. No probe was run this turn.

## Files

| File | Contents |
| --- | --- |
| [stages.md](./stages.md) | Stage readiness matrix (14 gates × verdict + evidence class) |
| [stage-01-identity-catalog-discovery.md](./stage-01-identity-catalog-discovery.md) | Catalog identity, seed data, discovery tools |
| [stage-02-site-soil.md](./stage-02-site-soil.md) | Best/worst ground, soil gates, rotation memory |
| [stage-03-nutrition.md](./stage-03-nutrition.md) | N credit, P/K uptake, fixation, loss paths |
| [stage-04-weather-climate.md](./stage-04-weather-climate.md) | GDD, frost, crusting, water stress |
| [stage-05-management-practices.md](./stage-05-management-practices.md) | Interseeding, grazing, termination seams |
| [stage-06-planting-calendar.md](./stage-06-planting-calendar.md) | Sep 1–Oct 5 window, gates, replant, insurance |
| [stage-07-growth-monitoring.md](./stage-07-growth-monitoring.md) | Stand advance, biomass, observation |
| [stage-08-termination-timing.md](./stage-08-termination-timing.md) | Termination/deadline semantics |
| [stage-09-termination-execution-grading.md](./stage-09-termination-execution-grading.md) | Termination execution vs combine/grading |
| [stage-10-service-economics.md](./stage-10-service-economics.md) | 5,000 ¢/ac service credit and no-sale rule |
| [stage-11-storage-residue.md](./stage-11-storage-residue.md) | No grain storage; residue handling |
| [stage-12-unsellable-by-design.md](./stage-12-unsellable-by-design.md) | Unsellable output, no-sale enforcement |
| [stage-13-profit-repeatability.md](./stage-13-profit-repeatability.md) | Fixed-seed loop, invariants, repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | What was verified, seed/scenario record, gaps |

## Key source anchors

- `src/farmbench/catalog/data/crops/cover_mix.json`
- `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`
- `src/farmbench/engine/phenology.ts#coverMixBiomassKgHa`, `#coverMixStageForStand`
- `src/farmbench/engine/crop-operations.ts#applyCoverTermination`
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
- `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#terminateIntercrop`, `#grazeCoverCrop`
- `src/farmbench/engine/harvest.ts#harvestToInventory`
- `src/farmbench/engine/scoring.ts#soilServiceCreditCents`
- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#FINAL_PLANTING_DAYS`
- `src/farmbench/tools/registry/observability.ts#get_crop_guide`, `#get_field_status`, `#get_seed_population_guide`
- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`
