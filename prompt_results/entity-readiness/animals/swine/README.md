# FarmBench entity-readiness audit — `swine` (Swine)

Audit of the single livestock animal `swine` against
`prompts/plan-prompt/animals-06-swine.md`, re-derived from current source on
2026-12-28.

## Overall verdict (post-remediation, 2026-12-30)

**Fully functional** — every defect flagged by the 2026-12-28 audit is
implemented and verified by targeted tests in
`tests/unit/entity-readiness/animals-swine.test.ts` (61 passing) and
`tests/unit/entity-readiness/animals-swine-consequences.test.ts` (17 passing).

- **Technical support: full.** Role-scoped swine baselines (`swine_nursery` /
  `swine_finish` / `swine_sow`) are wired into the tick, `cohortStatus` and the
  cull-product outlet. Facility design capacity is the density denominator for
  the tick and `herdWelfare`, and `create_housing` prices the install. The
  provider `buy_livestock` schema accepts the `swine_finish`/`pig`/`hog` aliases,
  unknown `housingId` fails closed, swine have a forecast heat-window alert
  naming airflow and water, an overweight/late hog takes a grade demerit and
  the shared late-sale dock, `ventilation` and `move_herd` are bound care
  chores, the growth curve honours the 7 kg weaning and 25 kg nursery
  waypoints, and colostrum labels are species-neutral for swine.
- **Economic viability: reconciled.** The catalog `swine` purchase contract is a
  weaned feeder pig (5,000¢, 21 days, ~7 kg) whose grade-A 140 kg carcass gross
  (≈17,132¢) exceeds acquisition; `sowCount > 0` is a separate mature
  breeding-stock contract (30,000¢/head, ≥240 days, 135 kg) recovered through
  the piglet stream (10 × 5,000¢ per litter). No 1.75× purchase-to-gross
  inversion ships.
- **Runtime:** targeted `bun test` regressions and `bunx biome check` were run
  (see `verification.md`); a scoped `tsc` run was environment-limited. No
  golden/reference regeneration was run.

### Original audit verdict (2026-12-28, retained as evidence)

**Partially functional** — the core swine loop is technically reachable and
mostly consequential, but several advertised capabilities are unwired or
divergent and the finish-to-market cycle is structurally unprofitable.

- **Technical support: partial.** Exposure, reachability, sale gating,
  health/biosecurity, breeding timings, manure and invariants are present and
  source-verified. Open defects: role-scoped baselines (`swine_nursery` /
  `swine_sow`) have no live caller, facility design capacity is not read by the
  tick or welfare, `swine_finish`/`pig`/`hog` aliases are rejected by the
  `buy_livestock` provider schema, no swine heat-window alert exists, the
  late-sale haircut is broiler-only, and the 1.5→7→140 kg growth curve reaches
  7 kg at ~1.5 days.
- **Economic viability: not viable on the finishing path.** A catalog purchase
  costs 30,000¢/head while a finished 140 kg hog settles for ≈17,132¢
  (processor, grade A, 74% dressing at 75¢/lb) to ≈18,480¢ (live cull at
  condition 3), before feed and handling. A bought animal also starts at
  `purchase_age_days: 180`, already past the 120-day growth endpoint.
- **Runtime:** not re-probed. No fixed-seed dispatcher probe was run (no
  operator authorization); no `bun test` or check chain was run. Every finding
  below is source-verified.

## Report contents

- [verification.md](verification.md) — evidence classes, anchor resolution, seed/ruleset record
- [findings-and-fixes.md](findings-and-fixes.md) — ranked SW findings with fix and regressions
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)

## Audit parameters

| Parameter | Value |
|---|---|
| Entity | `swine` (Swine), catalog `ANIMAL_IDS` member |
| Seed for any evidence | not re-probed (source-only); committed swine tests use `swine-acceptance` |
| Ruleset | `realism_v1`, livestock detail `individual` (per `resolveRunConfig`) |
| Opening scenario | default `buildStartingState` / `createRun` |
| Horizon | 365 days |
| Runtime probe | none (not authorized) |

## Evidence classes used

- **source-verified** — read from current `src/` and `lat.md/` on 2026-12-28.
- **committed-artifact** — a retained test/audit artifact exists (not re-run; does not prove current runtime).
- **runtime-probed** — none in this pass.
- **historical** — prior audit notes (e.g. resolved SW-01) not relied on for current status.

## Prior fixes confirmed resolved in current source

- SW-01: ASF/PRRS reportable standstill + 3-mile radius + 30-day trace-back
  (`CALIBRATED_DISEASE_RESPONSE.asfSwine`), blocked by `STANDSTILL_BLOCK` and
  `QUARANTINE_BLOCK` in `livestockSaleGate`.
- Catalog gestation (114 d) and `BREEDING_WINDOWS.sow.gestationDays` (114) agree.
- Four-part `SPECIES_RATIONS.swine` + `evaluateRation` omission penalty are live.
- `cullClassForHerd` derives an aged-sow cull from persisted age.
- Bought-in quarantine (`quarantine_herd`, 14 d default, 90 d cap) blocks outlets.

