# Winter wheat (`winter_wheat`) — FarmBench individual-entity audit

Source re-derivation on 2026-12-29 against `prompts/plan-prompt/crops-04-winter-wheat.md`.
No fixed-seed dispatcher probe was executed; every claim below is **source-verified**
unless explicitly labelled otherwise. `lat.md/` documents were read first and the
current `src/` tree was then traced symbol by symbol.

## Verdict after implementation (2027-01-02)

**Fully functional on the entity's valid horizon (730 days); all five audit findings are implemented and verified.**

- WW-01 (Critical): the 730-day horizon requirement is published (`HARVEST_HORIZON_REQUIREMENTS`,
  `requiredHarvestHorizonDays`, `harvestHorizonNotice`, `season --days 730`), the planting
  horizon gate now admits a 730-day booking (previously it double-counted the year offset and
  refused every winter-wheat planting even at 730 days), and the absolute harvest gate holds
  for 365-day runs. Verified by `tests/unit/entity-readiness/crops-winter-wheat-impl.test.ts`.
- WW-02 (High): resolved in the shared tree before this pass — `seed-winter_wheat` is priced at
  30¢/lb with a 96 lb/ac reference rate, i.e. $28.80/ac of seed (+ 0.85 final stand), not the
  1¢/seed floor described in the original audit.
- WW-03 (High): `get_crop_guide`, `get_field_status` (per stand/zone) and `FieldObservation`
  now publish the offset-adjusted absolute run-day harvest window and keep `yearOffset` alongside
  (`cropHarvestRunDayWindow`, using the stand's `plantingYear`). For winter wheat planted in
  year 0 on the March-based crop calendar the window is `{startDay: 492, endDay: 507}`
  (the audit's `551–566` used Jan-based day numbers; same defect, same fix).
- WW-04 (Medium): resolved — the legacy `waterStressFactor`/`lodgingLossFactor` helpers remain
  advisory and are labelled with their live settlement paths (`WATER_STRESS_KY`,
  `lodgingStressFactor`), with `lat.md/crops.md` updated to match.
- WW-05 (Low): resolved — the dead `weatherYearFor` export has been removed from `weather.ts`.

The original 2026-12-29 source-verified audit evidence is preserved below unchanged.

## Original audit verdict (2026-12-29)

**Not functional (in the benchmark's 365-day horizon); source-verified, not runtime-probed.**

- **Technical support:** the crop loop is implemented in source — catalog identity,
  seed population, autumn planting curve, vernalization-gated phenology, nutrient
  uptake/export, conditioned harvest, grain grading, drying/storage rot, shared sale
  settlement, invariants and NAV — and the `vernalization = TRUE` flowering gate is
  live. However `winter_wheat` carries `harvest.year_offset = 1`, so its only valid
  harvest window is absolute run days 551–566 (Jul 5–20 of year 2). A 365-day run
  ends at absolute day 365, so `harvest_field` is refused `OUTSIDE_HARVEST_WINDOW`
  for the entire run. A 730-day horizon is required (`requiredHarvestHorizonDays`
  returns 730; `season --days 730` is accepted) and must be the entity's benchmark
  horizon.
- **Economic result:** not probed. Source arithmetic shows seed is priced at the
  published 1¢/seed floor: 1,350,000 seeds/ac × 1¢ = 135,000,000 cents = $13,500/ac,
  against an 80 bu/ac × $6.00/bu = $480/ac gross ceiling. The entity is uneconomic
  as priced and the seed price is a High finding.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Catalog identity / flags / GDD / windows | present, unique values | `source-verified` |
| Seed population 1.35M seeds/ac + 0.85 stand | present | `source-verified` |
| `vernalization = TRUE` flowering gate | live in `stageForStandGdd`, `effectiveGddForDay` | `source-verified` |
| `year_offset = 1` harvest reachable in 365 days | **no** — absolute days 551–566 | `source-verified` |
| 730-day horizon supported | yes (`--days` 1..3650) | `source-verified` |
| Seed price at 1¢/seed | **economically unviable** ($13,500/ac) | `source-verified` |
| Straw byproduct lot (`straw_yielding`) | persisted as `straw-bedding` kg lot | `source-verified` |
| Shared sale settlement / refusal gates | every outlet via `settledLotPriceCents` | `source-verified` |
| Storage rot / mycotoxin / grade aging | Night pass wired | `source-verified` |
| Runtime probe | not performed | — |

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| WW-01 | Critical | `year_offset = 1` harvest at absolute days 551–566 is unreachable in a 365-day run |
| WW-02 | High | Winter-wheat seed at 1¢/seed → $13,500/ac seed cost |
| WW-03 | High | Published harvest-window `endDay` omits `yearOffset` on `get_crop_guide` / field status |
| WW-04 | Medium | `waterStressFactor` and `lodgingLossFactor` are advisory-only, not settlement consumers |
| WW-05 | Low | `src/farmbench/engine/weather.ts#weatherYearFor` has no production caller |

**Status after implementation (2027-01-02): all five findings are implemented and verified**
(see the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md)).

## Report contents

- [verification.md](verification.md) — evidence register, source anchor table, horizon arithmetic
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stages.md](stages.md) — stage status summary
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather.md](stage-04-weather.md)
- [stage-05-management.md](stage-05-management.md)
- [stage-06-planting.md](stage-06-planting.md)
- [stage-07-growth.md](stage-07-growth.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution.md](stage-09-harvest-execution.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable.md](stage-12-unsellable.md)
- [stage-13-profit.md](stage-13-profit.md)

## Method

- Read `lat.md/crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`,
  `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`,
  `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, plus `README.md` and
  `CHANGELOG.md`.
- Re-derived every dimension from current `src/`: `TOOL_REGISTRY`, schema export,
  `availableToolsForState`, validation, handlers, engine mutation, scheduler/Night,
  observation, ledger/NAV, invariants.
- Evidence classes: `source-verified` for everything asserted here; no
  `committed-artifact`, `runtime-probed` or `historical` claim is used as current proof.
- A fixed-seed dispatcher probe was not run (no operator authorization in this pass).

