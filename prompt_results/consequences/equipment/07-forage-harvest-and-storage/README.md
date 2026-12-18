# Consequence audit - forage harvest and storage

Source-first audit of neglected, delayed, mistimed, weather-damaged, contaminated or broken forage harvest equipment. Cutting, mowing, raking and baling are followed through moisture, heating, mold, feed refusal, cover-termination failure, shared-capacity loss, buyer/end-use refusal, ledger and NAV.

## Scope

Catalog ids are equipment ids. None of the four scoped implements appears in `starting_fleet` (`src/farmbench/catalog/data/equipment.json`), so every opening instance is absent and any instance is a purchased or leased unit with a generated `machineId`.

| Asset / current id | Catalog facts | Opening instance | Required coverage |
|---|---|---|---|
| Baler + hay equipment `baler_hay_equipment` | kind `baler`, tractor mount, 75 hp, 1.5 m, 7-day lead, 3,500,000c, capabilities `bale_straw`, `bale_forage` | none | `bale_straw`, `bale_forage`, pickup/knotter service, dry store, winterise, shared tractor hours/fuel |
| Forage cutter/mower `forage_cutter` | kind `mower`, tractor mount, 75 hp, 4.6 m, 5.5 ac/h, 7-day lead, 1,200,000c, capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `alfalfa`, `cover_mix` | none | `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, cutterbar care, cut-height calibration, winterise |
| Roller `roller` | kind `roller`, tractor mount, 75 hp, 6.1 m, 0-day lead, 700,000c, capability `roll` | none | `roll`, drum inspection, residue clean, wet-rolling penalty, structural failure, resale |
| Mulcher `mulcher` | kind `mulcher`, tractor mount, 75 hp, 4.6 m, 8 ac/h, 0-day lead, 1,200,000c, capabilities `mulch`, `terminate_cover` | none | `mulch`, `terminate_cover`, teeth/hammer care, guarded service, stone strike, safety, resale |

Coupling paths only (not scoped assets): `utility_tractor_75` (opening, condition 65, 3,200 h), `row_crop_tractor_150` (opening), barn/machine shed/hopper bin/fuel tank structures, forage windrows/lots, hay/silage inventory, herd rations, workers and contractor capacity.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seeds `2` and `3` specified, not executed |
| Ruleset | `realism_v1` - the single ruleset `resolveRunConfig` stamps; config id `standard` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical standard `buildStartingState` - one 40 ac F-001, one 60-head layer herd, ten-machine fleet, no forage implement |
| Observability | `full` (standard tier default, `src/farmbench/catalog/data/run-modes/modes.json`) |
| Livestock detail | requested `herd`; source resolves `individual` (`resolveRunConfig` hardcodes `livestock: { detail: 'individual' }`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for multi-season forage/cover legacy |

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` for this audit (the majority).
- **committed-artifact** - `lat.md/` docs, root `README.md`/`CHANGELOG.md`, catalog JSON when the doc is the claim and the source was not re-read.
- **runtime-probed** - none. No probe was authorized and none was run.
- **historical** - prior `prompt_results/` reports; used only as leads and reconciled in `findings-and-fixes.md`.

## Overall verdict

**Partially functional.**

## Technical-support result

**Partially functional.** The core forage loop is real and wired: `manage_forage` schedules mow/rake/bale work through the work-order scheduler; mowing opens a persisted windrow, curing advances on real weather with rain raising moisture and cutting quality, baling mints a provenance lot plus an ordinary hay inventory row, storage kinds enforce capacity, Night applies rot and a bounded combustion draw, lab tests cost cash and resolve after three days, and overdue mower/baler calibration notices exist. Wear, fuel, breakdown, repair, lay-up and resale run through the shared machinery system.

The material technical gaps are dead or unreachable consequence seams: bale combustion spread to structures/workers/liability cannot see forage bales; the wet-bale sale gate can never fire on a lot the bale path can mint; mulcher termination is refused on a whole-field stand by an empty `crop_scope`; the mulcher calibration has no consequence; the storage-cleanup recovery has no caller; and custom-hire replacement is a quote, not work.

## Economic result

**Partially supported.** Costs, losses and valuation are real where they fire: diesel burn from the shared tractor, machine wear reducing resale, repair quotes from the condition basis, bale storage cost per kg, lab fees, emergency feed purchases, and RFV/spoilage-scaled sale prices. NAV carries forage inventory at book and machinery at realistic resale with forced-liquidation haircuts.

The economic gate is weakened because unsafe (high combustion-risk) forage is still eaten by the herd, bale storage kind cannot be changed after baling, and spoilage shrink leaves the ledger without a matching expense, so profit and NAV can disagree. No runtime economy was re-probed.

## Highest-severity findings

1. **High** - unsafe/high-combustion-risk forage is consumed by the winter herd ration (`consumeStoredForage`), while the unsafe-forage gate runs only in the waste Night pass.
2. **High** - bale combustion spread and co-storage contagion cannot see forage bales (no `storageStructureId`, no top-level `moisturePct`), so the structure/worker/liability chain is unreachable.
3. **High** - the wet-bale sale gate is vacuous for reachable lots (baling refuses >22%), and persisted `combustionRiskPct` is never consulted at sale or feed.

## Per-asset consequence decisions

| Asset | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Baler | breakdown pauses order, repair quote/downtime | wear lowers condition/resale; overdue calibration haircut | shared tractor/implement capacity; blocked order requeues | machine condition, repair ids, lot moisture/quality | SERVICE_DUE, BALER_UNCALIBRATED, FORAGE_BALE_BLOCKED | repair/parts, re-bale, test, custom-hire quote | bale quality factor, RFV/spoilage sale price, resale | fuel/repair ledger, lot mint, sale |
| Forage cutter | breakdown pauses order; crop-scope refusal | wear, mower calibration quality loss, rain quality loss | shared tractor hours; pending cut blocks normal harvest | windrow record across seasons, last cut year | MOWER_UNCALIBRATED, windrow moisture/rain band | re-rake, re-bale, calibrate, repair | cut-window/rain price factor, cover scope | fuel/wear ledger, windrow state |
| Roller | breakdown only via generic machine hazard | compaction/crust penalty on wet pass | shared tractor capacity | field `lastRollYearIndex/Day`, crust loss | ROLL_PRE_PLANT / ROLL_WINDOW_CLOSED | repair | +2.5%/-3% yield-potential leg, resale | wear/fuel ledger |
| Mulcher | generic breakdown only; no stone-strike safety | calibration kind has no effect | shared tractor capacity | residue/compaction, mulch year stamp | MULCH_POOR_CONDITION | repair, calibration (no effect) | residue factor, resale | wear/fuel ledger |

## Caveats

All four implements are acquisition-gated, so the forage chain needs a purchase plus a compatible tractor before any trigger is reachable. Runtime was not re-probed: no tests, lint, typecheck, `lat check`, full checks or providers were run, and no verdict below is a runtime-probed claim. `lat.md/crops.md` and `lat.md/crop-operations.md` describe some seams (combustion spread, `cleanStorageStructure`, `forageAlerts` in observation) more optimistically than the current source; where they disagree, this audit follows the source and records the doc claim as committed-artifact.
