# Consequence audit - sprayers and application

Source-first audit of omitted, delayed, miscalibrated, contaminated,
misconfigured, broken or unsafe spraying: public tool -> label/hygiene gates ->
crop and neighbour effects -> recovery -> refusal -> ledger/NAV.

## Scope

Primary assets, with both the catalog `equipmentId` and the persisted
`machineId`:

| Asset | Catalog `equipmentId` | Persisted `machineId` | Coverage |
|---|---|---|---|
| Pull-type sprayer (60 ft) | `sprayer_pull_60ft` | `sprayer_pull_60ft` (opening fleet, condition 60) | `spray`; tractor mount; 75 hp; 18.3 m; 7 ac/h; burns through the tractor |
| Self-propelled sprayer | `sprayer_self_propelled` | generated `M-<n>` from `nextMachineId` on purchase/lease | `spray`, `transport_machine`; 36.6 m; 14 ac/h; 12 L/h; 400 L fuel tank; T3 tier gate, 35-day lead |

Coupling units: `utility_tractor_75` (opening, 75 hp) and
`row_crop_tractor_150` (opening, 150 hp). The self-propelled sprayer is not in
the opening fleet; the pull-type is. Catalog rows are in
`src/farmbench/catalog/data/equipment.json`; the opening fleet is
`starting_fleet` in the same file and is materialised by
`src/farmbench/engine/scenario.ts#buildStartingState`.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default); repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical standard opening (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Observability / detail | `full`; livestock detail `herd` declared, `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for carry-over / year-boundary assertions |
| Runtime probe | none - not authorized; no tests, lint, typecheck, `lat check`, full checks or providers were run |

## Evidence classes

- **source-verified** - read directly in current `src/farmbench/**` and the
  named lat.md design docs.
- **committed-artifact** - fixed in the shipped catalog/opening data.
- **runtime-probed** - none in this audit.
- **historical** - prior `prompt_results/` and `ux_playwright` text, used only
  as leads and never as proof.

Every material claim in the gate files carries one of these labels.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The spray pass itself is a
  complete, stateful chain: label gates, work windows, drift decisions,
  product consumption, efficacy, REI/PHI/plant-back stamps, resistance and
  carryover, calibration waste, breakdown/repair, freeze exposure, lay-up and
  once-keyed fines all exist in source. But several advertised consequence
  seams are dead in a live run: the uniform residue refusal
  (`sprayResidueRefusal`) is called by no outlet, boom-spill and machine-spill
  writers have no caller, and the hygiene domain is entirely opt-in.
- **Economic result: Partially functional.** Costs settle honestly (product
  value, fuel, labour, cleanout, rinsate, fines, repair, lay-up), but the
  benefit side is provisional (`estimate`/`low` magnitudes) and several
  careless-spraying costs are under-punished: residue-stamped grain sells
  normally, an unregistered sprayer pays nothing extra, and over-application
  beyond the booked reservation consumes no additional inventory value.

## Top findings

1. **High** - `sprayResidueRefusal` (`src/farmbench/engine/sprayer-hygiene.ts`)
   has no caller: `RESIDUE_REFUSAL` is never emitted by a crop, product,
   machine, donation, feed, salvage, insurance or collateral outlet.
2. **High** - The hygiene gate keys on `sprayerMachineId = machineId ||
   implementId`, so a bound tractor can receive (or drop) the residue record
   meant for the sprayer, and the caller can forge the id.
3. **High** - Registration is opt-in: never calling `manage_sprayer register`
   leaves the changeover gate, residue record and contamination record inert.
4. **Medium** - Annual label-rate caps never reset across crop years because
   `field.sprayRateByProduct` is only ever incremented.
5. **Medium** - `registerSprayer` rewrites the hygiene seam without
   `boomSpills` or `contaminationByMachine`, silently erasing prior records.
6. **Medium** - `recordBoomSpill`/`containBoomSpill` and
   `recordMachineSpill`/`containMachineSpill` have no live caller, so their
   Night settlement and alerts cannot be reached from a fresh run.
7. **Medium** - Over-application beyond the reserved inventory consumes
   nothing extra: the settlement loop leaves `remaining` L uncharged.

## Coverage caveats

- Both sprayers were traced through the same seams. Only the pull-type is
  opening; the self-propelled row was audited through the catalog plus the
  purchase/lease, calibration, hygiene, lay-up, repair and sale seams.
- No runtime was re-probed, so dispatcher-path success, seeded draws and
  second-season termination are source-derived, not executed.
- Where the design docs and the code disagree, the code is authoritative and
  the disagreement is recorded as a finding.
