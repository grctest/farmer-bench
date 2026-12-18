# Verification - farm structures, fuel and energy

## Source-derived checks (performed)

No code was executed for settlement; every check below is a read of current
`src/farmbench/**` plus arithmetic on the published constants.

| Check | Source | Derived value |
|---|---|---|
| Opening structures | `scenario.ts#STRUCTURES` | barn 2,000 sq_ft/70/2,500,000c; shed 3,000/70/2,000,000c; hopper 1,000 bu/70/800,000c; fuel tank 2,000 L/80/300,000c; water 1 farmstead/70/500,000c; fence 40 ac/60/400,000c |
| Opening diesel | `scenario.ts#OPENING_DIESEL_LOT` | L-001, 1,000 L, summer, 0%, clean |
| Opening assets | `scenario.ts#OPENING_INFRASTRUCTURE` | `grain_bin`, `silo` at condition 70; no `infrastructureAssetId` on any opening structure |
| Failure threshold | `infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT` | 20 |
| Structure wear | `finance/structure-wear-night.ts#structuresWearNight` | 0.5 point every 30 days = 6 points/year |
| Storm cap | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` | 40 per event (severity 1) |
| Flood cap | `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `#FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` | 15 + up to 10 |
| Sandbagging | `#SANDBAGGING_COST_CENTS` | 25,000c outside a flood window, 0c inside |
| Housing | `#HOUSING_SQ_FT_PER_HEAD`, `#FAILED_BARN_CAPACITY_LOSS_HEAD` | 20 sq_ft/head; 20 head lost per failed barn |
| Shed | `#SHED_SQ_FT_PER_IMPLEMENT` | 200 sq_ft/implement |
| Tank leak draw | `machinery.ts#fuelTankLeakLitres` | `round((100-c)/100 x 2, 2)` -> 1.6 L at c=20, 1.1 at 45, 0.4 at 80 |
| Tank leak bill | `fuel-pricing.ts#tankLeakLossLitres` | `(40-c) x 2` for c<40 -> 40 L at c=20 (82,000c), 80 L at c=0 (164,000c), 0 at c>=40 |
| Restore | `fuel-pricing.ts#fuelTankLeakSettlement` | `restoredLitres = litresLost`; no consumer outside `fuel-pricing.ts` |
| Reserve | `machinery.ts#FUEL_TANK_RESERVE_L` | 5 L; `fuelBurnAgainstReserve` never burns below it |
| Yard capacity | `machinery.ts#YARD_TANK_CAPACITY_L` | 2,000 L; `orderYardFuel` refuses over-capacity |
| Diesel quote | `machinery.ts#dieselQuoteCentsPerL`, `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` | catalog base or 120c fallback, shock x macro |
| Delivery | `fuel-pricing.ts#fuelDeliveryCostCents` | (price+15c/L) less 2%/5% at 500/1,000 L |
| Outage | `power-system.ts#MAX_OUTAGE_DAYS`, `#reportGridOutage` | 1..30 days; `ALREADY_OUT` unless `extend` |
| Generator | `power-system.ts#GENERATOR_FAILED_CONDITION_PCT`, `#generatorBurnForNight` | failed at <=20; 20 kW burns 1 L/night; 100 L reserve |
| Reserve alert | `power-system.ts#GENERATOR_LOW_RESERVE_NIGHTS` | alert below 2 nights |
| Load shedding | `power-system.ts#POWER_LOAD_SHEDDING_MODE` | `skip_all` |
| Greenhouse | `greenhouse-climate.ts` | fault 0.004/night, 7 days, residual 1,500c, service 2,500c |
| Protected kinds | `protected-cultivation.ts#PROTECTED_STRUCTURES` | greenhouse 1.35x/900c per night, high tunnel 1.18x/100c, nursery 1.1x/200c, cold frame 1.06x/0c |
| Storage safety | `infrastructure-assets.ts` | dust advisory 40/refusal 60; explosion <=25 points, <=10% lot, 25,000c liability, chance <=0.05 |
| Bale spread | `#BALE_FIRE_SPREAD_CONDITION_LOSS_PCT`, `#BALE_FIRE_SPREAD_LIABILITY_CENTS` | 5 points + 10,000c |
| Machine fire | `machinery-system.ts#MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`; `emergency-response.ts#MACHINE_FIRE_CLEANUP_COST_CENTS` | 2%/machine-year; 4,500c cleanup |
| Lay-up | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | 8,500c/machine |
| Incidents | `emergency-response.ts#INCIDENT_PLAYBOOKS`, `#MAX_INCIDENTS`, `#MAX_UNMITIGATED_LOSSES` | barn fire 45,000c/day, flood 22,000, chemical spill 18,000, power outage 12,000; 12 retained; 4 losses |
| Energy | `diversified-enterprises.ts` | resale 60%, decommission 10%, export share 50%, settlement day 365, digester capital 2,000,000c |
| Non-crop insurance | `non-crop-insurance.ts#NON_CROP_BASE_RATE_PCT`, `#nonCropRequiredCents` | structure 1.5%/year, 80% coinsurance; bare-asset loss resolves `NO_LOSS_RECORD` |
| NAV | `scoring.ts#computeNav`, `#outstandingObligationsCents` | structures at resale; decommission payable inside obligations |

## Authorized probes

None. The prompt allows a minimal fixed-seed public-dispatcher probe only with
explicit operator authorization; none was given. No probe was run, no hashes
were recorded, and no model provider was contacted.

## Replay / year-boundary assertions (source-derived)

- `clock.ts#advancePhase` is the only rollover: day 365 night -> year 1, day 1,
  morning; it touches no structure, fuel, power or incident state. No reset
  writer for condition, storm/flood stamps, spoilage, contamination, outage
  debt or fuel grade was found.
- Once keys are year-scoped and stable: `fuel-tank-leak:<tank>:<year>:<day>`,
  `energy-settlement:<site>:<year>`, `biogas-settlement:<digester>:<year>`,
  `power-export-settlement:<year>:<sequence>`,
  `decommission-book:<asset>`, `decommission-discharge:<asset>`,
  `settlement:incident-response:<incident>:<action>`,
  `settlement:incident-loss:<incident>:<deadline>`,
  `machine-fire-loss:<event>`, `machine-fire-cleanup:<event>`.
- A year-2 settlement can post again for a new year without re-paying year 1;
  decommission liability is booked once and discharged once.
- `machinery-system.ts#layUpProtectionActive` treats `layUpThroughYearIndex:
  year + 1` as cover in the following year (two winters per lay-up).
- `floodProtectedThroughDay`/`floodProtectedYearIndex` are persisted but never
  enforced (F-12-07): protection survives into later years until a flood
  night consumes it.
- Incidents are year-crossing: `advanceIncidentsNight` uses
  `yearIndex * 365 + day`, so an incident opened in year 1 keeps charging in
  year 2.
- Replay from a restored pre-state is deterministic and replaces the result;
  a within-day re-entry would double the un-once-keyed dust-explosion/bale
  postings, which the once-per-day Night order does not expose.

## Explicit non-re-probed statement

Runtime behaviour was **NOT re-probed**. No tests, lint, typecheck,
`lat check`, full checks or live model providers were run. All gate verdicts
are source-derived; reachable probabilities, exact opening NAV, hash equality
and second-season termination are argued from source, not measured. The
`resolved` claims about prior findings are marked historical where they come
from prior reports and source-verified where current code is cited.

## Documents consulted

- Fully read for this audit: `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/machinery-labor.md`, `lat.md/environmental-systems.md`,
  `lat.md/land-water.md`, `lat.md/finance-night.md`, `lat.md/invariants.md`,
  `lat.md/state-seams.md`, `README.md`.
- Searched for this prompt's anchors (not read end-to-end): the remaining
  top-level `lat.md/*.md` (e.g. `scheduler.md`, `scoring.md`, `simulation.md`,
  `state-model.md`, `design-decisions.md`, `persistence.md`, `weather.md`,
  `compliance-trade.md`, `crops.md`, `livestock.md`, `livestock-systems.md`,
  `finance.md`, `enterprise-economics.md`, `marketing-channels.md`,
  `catalog.md`, `validity.md`, `provenance-integrity.md`) and `CHANGELOG.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- Prior `prompt_results/consequences/equipment/12-farm-structures-fuel-and-energy/*`
  read as historical leads only; every claim was re-checked against source.

## What would refute this audit

- A live caller of `fuel-pricing.ts#fuelTankLeakSettlement`'s `restoredLitres`
  that writes back to the yard lot.
- An opening-state link from `grain_bin_hopper` to the `grain_bin` asset
  outside `scenario.ts`.
- A reader of the `perimeter_fence` structure in predation, escape, theft or
  compliance.
- A producer of `fuelContaminationPct`/`fuelQualityStamp` on a diesel lot or a
  caller of `machinery.ts#stampMachineFuelQuality`.
- A power gate in the bulk-tank or flower-cooler cooling path.
