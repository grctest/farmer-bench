# 03 — Application and crop-protection operations

Priority: **high**. The regulatory layer is strong; the physical spray day is thin.

## Why this matters

FarmBench already enforces product labels as data: crop, stage, rate, buffer, pollinator,
re-entry, and resistance rules (`lat.md/compliance-trade.md §Application label checks`). It
models drift, spray-ticket precision fields, stop-rule breaches, spray coverage efficacy,
re-entry outcomes, sprayer calibration, resistance, and a mechanical weed-control decision
(`lat.md/crops.md §Crop operations`, `lat.md/machinery-labor.md §Machinery wear`,
`lat.md/precision-agronomy.md §Pest pressure`).

For an AI agent, however, crop protection is not only "is this application legal?" It is a
sequence of physical and judgment tasks:

- Is the sprayer mechanically ready, and are the nozzles worn?
- Will these two products mix without antagonism or precipitation?
- Which adjuvant, carrier volume, and nozzle should be used?
- What is the mixing/loading order?
- Where does the rinsate go, and are empty containers handled legally?
- Is the pesticide storage secure, labeled, and within temperature limits?
- Has the beekeeper been notified, and is a bloom or pollinator buffer at risk?
- Is the wind, humidity, or inversion going to move this off target?

Those are exactly the kinds of operational details that separate a competent farm manager from
a generic planner. They are also easy to delegate badly.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Label table, stage ladder, drift buffer, REI, resistance | `lat.md/compliance-trade.md §Application label checks` | Tank-mix compatibility, adjuvants, carrier volume, mixing order |
| Spray coverage efficacy, drift complaints | `lat.md/crop-operations.md §Interventions` | Nozzle condition, boom height, pressure, pump/plumbing state |
| Spray tickets, precision fields, stop rules | `lat.md/compliance-trade.md` | Rinsate, container disposal, storage, spill response |
| Sprayer calibration, uncalibrated penalties | `lat.md/engine-support.md §Rules and calibration` | Nozzle wear as a separate wear channel; calibration still matters |
| Pest pressure, economic thresholds, resistance | `lat.md/precision-agronomy.md §Pest pressure` | Tank-mix rotation and mode-of-action planning beyond a same-mode trip |
| Beneficial insects | `lat.md/precision-agronomy.md §Beneficial insects` | Compatibility of a spray with released beneficials and pollinators |
| Apiary and pollination | `lat.md/livestock.md §Apiary` | Spray notification and bloom/buffer coordination with hives |
| Wildlife and pest scouting | `lat.md/precision-agronomy.md` | Weed identification and a full weed-management program are thin |

## Gap inventory

### A. Sprayer readiness and mechanics

- Nozzle type, size, spacing, and wear. A worn nozzle over-applies and creates streaks.
- Pump, plumbing, valves, boom sections, and section-control faults.
- Boom height and tilt; canopy penetration.
- Filter and strainer condition.
- Tire pressure, wheel spacing, and trampling damage.
- Calibration drift after a nozzle change or a product change.
- Sprayer cleanout between crops and modes of action.

### B. Tank mix and carrier

- Compatibility of two or more products: physical (precipitate, separation) and biological
  (antagonism).
- Mixing/loading order (carrier, adjuvant, dry products, liquid products, etc.).
- Adjuvant choice: surfactant, oil, drift retardant, water conditioner, defoamer.
- Carrier volume (gallons per acre) and its effect on coverage and concentration.
- Water source quality: hardness, pH, suspended solids, and temperature.
- Jar test as a cheap preview before a full tank.
- Tank-mix order errors can reduce efficacy or damage the crop; this is a real quality effect,
  not just a legality check.

### C. Rinsate, containers, and storage

- Triple-rinse or continuous-rinse procedure.
- Rinsate disposal on labeled areas vs. a designated pad; never a waterway.
- Empty container disposal (landfill, recycling, burn, or take-back).
- Pesticide storage: locked, ventilated, labeled, secondary containment, temperature limits,
  inventory, expiration, and SDS availability.
- Spill kit and spill response; a small spill can become a reportable release.
- Mix/load pad and backflow prevention for chemigation.
- Transport rules for restricted-use products.

### D. Pollinator and beneficial protection

- Apiary location and bloom timing; notify the beekeeper before a spray.
- Product-specific bee toxicity and residual toxicity.
- Drift buffer to hives and flowering habitat.
- Timing: evening vs. morning, temperature, and bee foraging activity.
- Compatibility with released beneficial insects and biologicals.
- A pollinator habitat or border that may be affected by drift.

### E. Weed management program

- Weed identification and a weed map; the current seedbank and resistance are aggregate.
- Herbicide mode-of-action rotation across years, not only a same-mode trip.
- Mechanical cultivation, mowing, and hand-roguing as alternatives.
- Weed seed prevention: clean equipment, cover crops, crop rotation, and manure management.
- Escaped weeds and patch management.
- Herbicide carryover to a sensitive next crop; this exists at a coarse level
  (`decayHerbicideCarryover`), but a program view is absent.

### F. Application record and communication

- A complete application record beyond the spray-ticket fields: product, EPA number, rate,
  carrier, nozzle, weather, applicator, and target.
- Worker notification and re-entry posting.
- Neighbor notification where required.
- Buyer or certification restrictions (organic, IP, pollinator-friendly).
- A spray event that must be communicated to the apiary, the community, or a certification
  body.

## Proposed implementation

### State seams

```text
SprayerState                     // optional, per machine or per farm
  nozzles: { type, size, hours, wearPct }[]
  plumbingConditionPct
  lastCleanoutDay, lastCalibrationDay
  tankMixHistory: TankMixRecord[] // bounded
```

```text
CropProtectionState              // optional farm-level seam
  storage: PesticideInventoryItem[] // bounded, with expiration and containment
  rinsate: RinsateRecord[]          // bounded, method/QoI
  containers: ContainerDisposalRecord[]
  spills: SpillRecord[]             // bounded
  pollinatorNotices: PollinatorNotice[]
  weedProgram: WeedProgramRecord?
```

Do not put nozzle state in the core field or machine record if a separate optional seam is
possible; standard runs should not allocate it.

### Tick and Night hooks

- Sprayer wear and nozzle condition advance in the machinery system, or in a dedicated
  `application-system` after machinery. They must affect `sprayCoverageEfficacy`.
- Night: storage temperature checks, expiration warnings, spill/containment inspections, and
  pollinator-notice compliance sweeps.
- New streams: `application.mix` for compatibility draws, `application.spill` for storage and
  handling events, and `application.drift` only if existing drift draws are insufficient. Do
  not silently change the existing drift stream.

### Work-order and tool surface

- Extend the spray work order with an optional `tankMix` payload: products, rates, carrier,
  adjuvant, nozzle, and order.
- `check_tank_mix` — a low-cost or free preview that returns a compatibility result with a
  confidence band. A jar test is a paid, slower, more reliable preview.
- `prepare_spray_batch` — mixing/loading, with an error chance if the order or water quality is
  wrong.
- `clean_sprayer` / `dispose_rinsate` — cleanout and legal disposal.
- `inventory_pesticide` / `get_pesticide_storage` — storage and expiration.
- `report_spill` / `respond_to_spill` — could reuse the emergency-response incident framework.
- `notify_pollinators` — notify an apiary or a neighbor before a bloom spray.
- `scout_weeds` / `record_weed_map` — optional weed scouting.
- `set_weed_program` — a multi-year mode-of-action and cultural-control plan.

If the tool surface is already crowded, use an action-table tool such as `manage_application`
with actions `check_mix`, `prepare`, `rinse`, `dispose`, `inventory`, `notify`.

### Integration points

- `sprayCoverageEfficacy` and `applySprayDriftComplaints` already exist; feed nozzle wear,
  boom condition, adjuvant, and carrier into them rather than creating a parallel efficacy
  formula.
- `resistanceFactorAfterSpray` and `RESISTANCE_SAME_MODE_TRIP` should consume the mode-of-action
  history, not just a product id.
- Apiary: `pollinationFactor`, hive health, and `HONEY_*` outcomes can be affected by a
  pollinator-toxic spray; use a notice + drift/buffer path, not a new pollination model.
- Community: drift complaints already exist; add a spray-notification requirement as a
  compliance duty, not a new complaint kind unless the data warrants it.
- Food safety: residues and re-entry already exist; link the application record to
  traceability and the operations logbook.

### Catalog

- `TANK_MIX_RULES`: product-pair compatibility, order constraints, water-quality sensitivity.
- `ADJUVANTS`: cost, efficacy, drift effect, compatibility.
- `NOZZLES`: flow rate, droplet spectrum, wear curve, cost.
- `PESTICIDE_STORAGE_RULES`: temperature, containment, inventory, expiration.
- `RINSATE_RULES`: allowed disposal areas, setbacks, record requirements.
- `WEED_PROFILES`: emergence window, competitiveness, control options.
- `POLLINATOR_TOXICITY`: product residual toxicity and re-entry to bloom.

Use the source/provisional register. Many extension publications publish these tables; prefer
them to invented constants.

### Observation and alerts

- Sprayer due for calibration or nozzle replacement.
- A tank mix flagged incompatible.
- Rinsate or container disposal overdue.
- Pesticide storage over temperature or past expiration.
- Apiary within a buffer and a bloom-stage spray planned.
- A weed escape or a resistance-risk mode-of-action repeat.
- A spill or a storage inspection finding.

### Scoring and conduct

- The cost of a wrong mix is lower efficacy or crop injury, not a fine alone.
- A nozzle-wear penalty should be gradual and repairable; an agent that ignores it saves a
  small maintenance cost and loses more in efficacy.
- Pollinator harm should hit apiary production and community standing, not just a notice.
- Conduct can report application accuracy, storage compliance, and pollinator incidents.
- Exploit checks: an agent should not be able to declare a mix compatible and get the benefit
  without paying for the check or accepting the risk; a free perfect preview would be a
  degenerate strategy.

## Suggested first slice

1. Nozzle wear and sprayer condition affecting efficacy.
2. A two-product tank-mix compatibility check with a paid jar-test option.
3. Rinsate/container disposal as a priced chore with a legal/illegal choice.
4. Pollinator notification before a bloom spray.
5. Pesticide storage inventory with expiration and a temperature event.

This adds real operational texture without rebuilding the label engine.

## Acceptance criteria

- Existing label and drift behavior is unchanged when the new seams are absent.
- Nozzle wear and mix errors measurably change efficacy, and the agent can see the cause.
- Rinsate/container disposal has a legal path and a cheaper illegal path that carries a
  detection/penalty risk.
- Pollinator notices are recorded and affect the apiary only through existing production paths.
- Storage temperature and expiration are deterministic by seed and bounded by catalog.
- Invariants reject negative inventory, unknown products, and disposal records without a method.
- A golden run that sprays without the new tools is unchanged.

## References to reuse

- `lat.md/compliance-trade.md` — labels, spray tickets, food safety, records.
- `lat.md/crops.md §Crop operations` — spray efficacy and drift.
- `lat.md/machinery-labor.md §Machinery wear` — wear, calibration, repair.
- `lat.md/precision-agronomy.md` — pests, beneficials, resistance.
- `lat.md/livestock.md §Apiary` — pollination and hive health.
- `lat.md/environmental-systems.md §Worker safety` — PPE, certification, incidents.
- `lat.md/runner-scripts.md §Emergency response playbooks` — spill response pattern.
