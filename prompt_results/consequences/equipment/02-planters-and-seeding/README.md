# Consequence audit - planters and seeding

Audit of neglected, delayed, miscalibrated, misconfigured, contaminated or broken planting
equipment, established source-first from `src/farmbench/**` and the catalogs before any prior
report was read.

## Scope

Primary assets are the three catalog planter ids (catalog `equipmentId` = opening instance
`machineId`; purchased instances get a generated `machineId` from `nextMachineId`):

| Asset | Tier | Mount | Power | Width | Rate | Crop scope | Lead | Opening |
|---|---|---|---|---|---|---|---|---|
| `planter_8row` | T1 | tractor | 75 hp | 6.1 m | 5 ac/h | unrestricted (`[]`) | 0 d | yes, condition 65, hours `null`, resale anchor 1,000,000c |
| `planter_16row` | T2 | tractor | 150 hp | 12.2 m | 9 ac/h | unrestricted (`[]`) | 21 d | no |
| `potato_planter_4row` | T2 | tractor | 150 hp | 3 m | 3 ac/h | `["potato"]` | 28 d | no |

All rows **[source-verified]** against `src/farmbench/catalog/data/equipment.json`
(`machines[]`, `starting_fleet[]`), `src/farmbench/catalog/equipment.ts#MachineSchema` and
`src/farmbench/engine/scenario.ts#buildStartingState` (opening machines built through
`withRecomputedResale`). Only the 8-row planter is in the opening fleet; the 16-row and potato
planters are T2 acquisition-gated and were not executed.

Coupling assets: `utility_tractor_75` (opening, 75 hp, 70 L tank) and `row_crop_tractor_150`
(opening, 150 hp, 250 L tank); `row_crop_tractor_300` is catalog-only.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seeds `2` and `3` specified, **not executed** |
| Ruleset | `realism_v1` resolved by `src/farmbench/engine/run-config.ts#resolveRunConfig` (the prompt default says `standard`, but the source forces one ruleset) |
| Opening scenario | canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Observability / detail | `full`; livestock detail `individual` resolved by `#resolveLivestockDetail` (prompt default `herd`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730-day reasoning is source-derived for year-boundary claims only |

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` and catalogs for this audit.
- **committed-artifact** - checked-in `lat.md/`, `README.md`, `CHANGELOG.md`, `docs/reference/`.
- **runtime-probed** - none. No probe was authorized; no tests, lint, typecheck, `lat check`,
  full checks or live providers were run.
- **historical** - the prior files in this folder (`F-02-01`..`F-02-03`), used only as leads.

## Overall verdict

**Partially functional.**

**Technical support - Partially functional.** The shared planting chain is real and
stateful: catalog-derived capacity, power/crop-scope/service/lay-up/lease binding gates,
seed gated and consumed once per work order, a persisted stand with population/quality and
seedbed/downforce/depth/compaction terms, machine wear capped per pass, breakdown/pause/
repair/resume, Night auto-service, fire settlement, lien-aware sale, and year-boundary
persistence. The gaps are specific: seed-lot contamination has a reader but no producer and
its exit gate has no caller; `clean_implement` charges cash but nothing reads fouling;
planter calibration is read at completion rather than at the pass; and the planter's fuel
calibration debit is resolved against the tractor, so calibrating the planter cannot clear
it.

**Economic result - Partially functional.** Planting is input-heavy and its losses are
bounded, but the same planter carries two incompatible resale prices: holding NAV and
`sell_machine` use the 25%-haircut appraisal, while the auction hammer omits that haircut.
On the opening 8-row planter that is roughly 750,000c carrying value versus a ~955,000c
expected auction net, so an auction can raise terminal NAV by ~200,000c per machine. The
16-row and potato planter economics are catalog-derived only (T2 certification, 21/28-day
lead, 150 hp power unit).

## Highest-severity findings

1. **High** - auction hammer omits the used-machine haircut applied by NAV and `sell_machine`
   (`machinery.ts#auctionRealisedGrossCents` vs `#realisticResaleValueCents`).
2. **High** - planter fuel-calibration uplift reads the power unit's `calibrationDays`; a
   calibrated planter never clears the 8% debit (`machinery-system.ts#regimeFuelUplift`).
3. **High** - seed-lot contamination is unwritable and `seedLotExitGate` is uncalled, so the
   contamination/buyer-refusal chain is not implemented end to end.
4. **Medium** - `configure_machine` planter stamps (seed plate, meter) are not authoritative
   at planting; only the order arguments are read.
5. **Medium** - `clean_implement` is a paid action with no settlement consumer, repeats the
   charge, and keeps no cleanout history.
6. **Medium** - planter calibration penalty is settled from the completion-day stamp
   (prior F-02-01, still open).
7. **Medium** - the potato planter is a generic scoped planter: no seed-piece quality,
   cut-seed contamination, bruising/rot, cup/knife service or specialist downtime model, and
   it carries no catalog implement weight.
8. **Medium** - the machine-spill settlement has no producer (`recordMachineSpill` has no
   caller); waste-record spills are a separate chain.

## Caveats

- No runtime behavior was re-probed, so all behavioural statements are source-derived; gate
  10 and the 730-day rows are explicitly **not verifiable** without an authorized probe.
- The 16-row and potato planters were never acquired or executed; their chains are the shared
  seams plus catalog rows.
- Prior audit files in this folder are **historical**; `findings-and-fixes.md` records each
  one as still open with current evidence.
