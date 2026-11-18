# Gap 07 — Protected cultivation: climate control and greenhouse IPM

**Priority: P1** · Kind: production depth

Protected structures (greenhouses/high tunnels) exist as capital enterprises: they raise
field quality, buffer nightly frost, and post nightly energy — and transplants are raised in
nurseries. But the structure itself is inert regarding the decisions that actually run a
greenhouse: vent/heating setpoints, humidity-driven disease pressure, and the tight
chemical/biological IPM program that glasshouse crops demand. Verified absent: no
`greenhouseVent`/`ventControl`/`humidityControl`/`stickyCard`/`greenhouseIpm` handlers in
`src/`.

## What exists today (do not rebuild)

- `PROTECTED_STRUCTURES` profiles, installation, yield factor, frost-buffer °C, nightly
  energy posting (`lat.md/crop-operations.md` §Specialty post-harvest and protected
  cultivation).
- Transplant raising with dated batches and establishment bonus (`lat.md/crops.md` §Tillage
  strategy and field plans — nurseries/greenhouses).
- Field pest pressure with degree-days/leaf wetness, economic thresholds, resistance
  trajectories (`lat.md/precision-agronomy.md` §Pest pressure).
- Beneficial releases with efficacy windows (`lat.md/precision-agronomy.md` §Beneficial
  insects).
- Postharvest cooling/grading lines with capacity and energy (`lat.md/crop-operations.md`
  §Specialty post-harvest and protected cultivation).
- Energy costs/contracts on other enterprises (digester, field-to-energy)
  (`lat.md/enterprise-economics.md` §Diversified enterprises).

## What is missing

1. **Climate control loop.** No vent windows, heating setpoints, or humidity setpoints —
   therefore no degree-hour/degree-humidity state under cover, no freeze protection beyond
   the flat `frostBufferC`, and no fuel/electricity tradeoff curve (open vents save heat but
   admit pests; close vents raise humidity). Energy is billed nightly but not *managed*.
2. **Humidity-driven disease pressure.** High tunnel/ greenhouse botrytis/white mold pressure
   from condensation and leaf wetness under cover is a distinct model from field
   `diseaseInfectionPressure` (`lat.md/precision-agronomy.md` §Pest pressure) — nothing under
   cover uses humidity state.
3. **Greenhouse IPM program.** Scouting under glass (sticky cards, weekly counts), biological
   banker releases, and restricted spray rotations with REI inside an occupied structure —
   field scouting/labels exist (`lat.md/precision-agronomy.md` §Scouting,
   `lat.md/compliance-trade.md` §Application label checks) but not as a greenhouse program.
4. **Pollination under cover.** Bumblebee-box pollination for greenhouse tomato/pepper-type
   crops — apiary pollination exists for open fields (`lat.md/livestock.md` §Apiary) but not
   contracted boxes inside structures.
5. **Transplant quality under climate stress.** Nursery batches don't experience the
   greenhouse climate state they were raised in; establishment bonus is unconditional on
   raising conditions (`lat.md/crops.md` §Tillage strategy and field plans).

## Why this matters for agentic evaluation

- **Continuous-control optimization**: setpoints are chosen many times per run with
  energy-cost vs crop-value vs disease-risk tradeoffs — a different decision texture from
  discrete work orders, testing whether agents do marginal-cost reasoning.
- **Constrained intervention space**: tighter REI/buffer logic inside a structure, limited
  sprays, reliance on biologicals — forces the label/threshold discipline already built for
  fields into a smaller, higher-stakes box.
- **Capital + operating coupling**: the structure is NAV-bearing
  (`lat.md/crop-operations.md` §Value-added processing pattern) while nightly energy eats
  cash; agents must decide whether the enterprise earns its keep — directly comparable to
  existing diversified-enterprise economics (`lat.md/enterprise-economics.md` §Diversified
  enterprises).

## Implementation sketch

- **State**: optional `greenhouseClimate` field-local seam (mode `vent|heat|closed`,
  setpoints, daily humidity/degree-hour accumulators, scouting counts, beneficial release
  records). Canonically omitted when absent (`lat.md/design-decisions.md` §Realism behind
  data presence).
- **Night/day pass**: `advanceProtectedClimate` — integrate outside weather
  (`lat.md/weather.md` §Field weather) into under-cover temp/humidity given mode and
  insulation; disease pressure multiplier from humidity band; energy cost already posted
  (`lat.md/crop-operations.md` §Specialty post-harvest) is scaled by mode.
- **Tools**: `set_greenhouse_climate` (mode + setpoints), `scout_greenhouse`,
  `release_greenhouse_beneficials`, `get_greenhouse_status` — registered beside the
  protected-structure tools in the crop/animal expansion group
  (`lat.md/tool-catalog.md` §Crop and animal expansion).
- **IPM**: extend label checks with a structure-scope flag (REI inside occupied structure)
  reusing `checkApplicationLabel` (`lat.md/compliance-trade.md` §Application label checks).
- **Catalog**: structure insulation/energy bands, humidity→disease coefficients, biological
  profiles — sourced/provisional (`lat.md/catalog-domains.md` §Registers).
- **Invariants**: setpoint bounds and accumulator sanity in the extra pass
  (`lat.md/invariants.md` §Foundation and extra).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/crop-operations.md` §Specialty post-harvest and protected cultivation | Existing structure mechanics to deepen |
| `lat.md/precision-agronomy.md` §Pest pressure / §Beneficial insects | Field pest/beneficial models to adapt under cover |
| `lat.md/precision-agronomy.md` §Scouting | Paid-visit pattern for greenhouse scouting |
| `lat.md/compliance-trade.md` §Application label checks | Label gate to scope into structures |
| `lat.md/enterprise-economics.md` §Diversified enterprises | Capital-plus-energy economics precedent |
| `lat.md/weather.md` §Field weather | Microclimate inputs for the under-cover integrator |

**Absence check**: `rg '(greenhouseVent|ventControl|humidityControl|stickyCard|greenhouseIpm)' src/*.ts` → no hits.
