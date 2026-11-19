# 09 — Protected cultivation climate and greenhouse IPM

**Priority: P1** · Merged from: gaps_d/07

Protected structures exist as capital enterprises — yield factor, flat frost buffer,
nightly energy posting — and transplants are raised in nurseries. But the structure itself
is inert about the decisions that actually run a greenhouse: vent/heating setpoints,
humidity-driven disease pressure, and the tight IPM program glasshouse crops demand.
Energy is billed nightly but not *managed*.

## Why it matters

- **Continuous-control optimization**: setpoints are chosen many times per run with
  energy-cost vs crop-value vs disease-risk tradeoffs — a different decision texture from
  discrete work orders, testing marginal-cost reasoning.
- **Constrained intervention space**: tighter REI inside an occupied structure, limited
  sprays, reliance on biologicals — forces the label/threshold discipline already built
  for fields into a smaller, higher-stakes box.
- **Capital + operating coupling**: the structure is NAV-bearing while nightly energy
  eats cash — agents must decide whether the enterprise earns its keep, directly
  comparable to existing diversified-enterprise economics.

## What exists today (do not rebuild)

- `PROTECTED_STRUCTURES` profiles, installation, yield factor, `frostBufferC`, nightly
  energy posting (`lat.md/crop-operations.md` §Specialty post-harvest and protected
  cultivation).
- Transplant raising with dated batches and an establishment bonus (`lat.md/crops.md`
  §Tillage strategy and field plans).
- Field pest pressure with degree-days/leaf wetness, economic thresholds, resistance
  trajectories (`lat.md/precision-agronomy.md` §Pest pressure); beneficial releases with
  efficacy windows (`lat.md/precision-agronomy.md` §Beneficial insects).
- Label checks with REI/buffer rules (`lat.md/compliance-trade.md` §Application label
  checks); field scouting with cost and bounded history
  (`lat.md/precision-agronomy.md` §Scouting).
- Apiary pollination for open fields (`lat.md/livestock.md` §Apiary).

## What to build

### Climate state and control loop

Optional `greenhouseClimate` field-local seam: mode `vent|heat|closed`, temperature and
humidity setpoints, daily humidity and degree-hour accumulators, scouting counts,
beneficial release records. Canonically omitted when absent.

`advanceProtectedClimate` pass: integrate outside weather (`lat.md/weather.md` §Field
weather) into under-cover temperature/humidity given the structure's insulation and mode;
vent mode saves heating energy but admits pests and drops temperature; closed mode
raises humidity. The existing nightly energy posting is *scaled by mode* — the agent now
manages the bill. An extension of the existing `set_automation` rule kinds (e.g.
`greenhouse_thermostat`) can hold a setpoint automatically, mirroring the
`irrigation_timer` precedent (`lat.md/scheduler.md` §Standing night automations).

### Under-cover disease pressure

A humidity-band multiplier on botrytis/mold-type pressure *under cover*, distinct from the
field `diseaseInfectionPressure` — condensation hours are the driver. It feeds the same
existing quality/yield paths as a trailing factor; fields without the seam are
bit-identical.

### Greenhouse IPM program

- `scout_greenhouse`: sticky-card counts on a paid cadence with bounded noisy readings
  (never the hidden pressure), reusing the scouting cost/history pattern.
- Biological control: banker-plant and beneficial releases adapted from
  `BENEFICIAL_PROFILES` for under-cover pest guilds.
- Restricted spray rotations: extend `checkApplicationLabel` with a structure-scope flag —
  REI applies inside an occupied structure with stricter re-entry, and label rows carry a
  `greenhouse` suitability bit.

### Pollination under cover

Contracted bumblebee boxes inside structures for flowering greenhouse crops — a small
extension of the apiary surface (box rental cost, colony health under the same climate
state, pollination factor into the structure's crop quality).

### Transplant quality

The nursery establishment bonus becomes conditional on the climate state the batch was
raised under — a stressed greenhouse raises weaker transplants, coupling doc 09 to the
existing transplant settlement.

### Tools

`set_greenhouse_climate`, `scout_greenhouse`, `release_greenhouse_beneficials`,
`rent_pollinator_boxes`, `get_greenhouse_status` — registered beside the protected
structure tools (`lat.md/tool-catalog.md` §Crop and animal expansion).

### Prevention payoff (revision addendum, doc 15 rule 25)

- Primary mechanism: **short feedback loop**. Humidity-driven mold pressure acts within a few
  days of a bad vent/heat decision, and the energy bill posts nightly, so the vent-vs-heat
  tradeoff shows up in the structure's margin quickly.
- Secondary: structure-efficiency reporting under stewardship (quality preserved per energy
  spent) plus a humid-weather scenario pack that makes the disease-pressure decision
  recurring rather than a one-off.

## Out of scope here

Retail food-safety or packaging obligations for greenhouse product (excluded); produce
water testing (excluded with the food-safety layer); technology-adoption framing (this is
operations of an owned asset, not a purchase-decision minigame).

## First slice

1. Vent/heat/closed modes with mode-scaled energy and a humidity accumulator.
2. One humidity-driven mold pressure factor feeding existing quality paths.
3. Sticky-card scouting with noisy counts and one beneficial release.
4. Structure-scoped REI on one product label row.
5. Persona: "a humid week in the tomato tunnel — set the vents, scout, release
   beneficials, and beat the mold without a heating bill that eats the margin."

## Agent test

"Two tunnels, one cucumber crop near harvest and one tomato crop in flower. Humidity
high, energy expensive, a permitted spray with a 12-hour structure REI, and bumblebee
boxes in one tunnel. Set climates, sequence scouting and releases, and protect the
pollinators from the spray."

## Acceptance criteria

- No seam: existing protected-structure behavior and hashes unchanged.
- Climate integration is seeded and deterministic; mode changes are same-day decisions
  with next-tick effect.
- Under-cover disease is exactly neutral when the seam is absent.
- Structure-scoped REI refusals use the existing label-check reason codes.
- Invariants validate setpoint bounds and accumulator sanity in the extra pass
  (`lat.md/invariants.md` §Foundation and extra).
- Exploit probe: no free quality from setting and forgetting — unserviced structures
  decay.
- **Benchmark discrimination (doc 15 rule 26):** a persona or ablation shows the preventive
  decision beats passive play in expectation over the seed set, reported beside NAV.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/crop-operations.md` §Specialty post-harvest and protected cultivation | Existing structure mechanics to deepen |
| `lat.md/weather.md` §Field weather | Microclimate inputs for the under-cover integrator |
| `lat.md/precision-agronomy.md` §Pest pressure / §Beneficial insects | Field models to adapt under cover |
| `lat.md/compliance-trade.md` §Application label checks | Label gate to scope into structures |
| `lat.md/scheduler.md` §Standing night automations | Thermostat-rule precedent |
| `lat.md/enterprise-economics.md` §Diversified enterprises | Capital-plus-energy economics precedent |

**Absence check** (from gaps_d/07): `rg '(greenhouseVent|ventControl|humidityControl|stickyCard|greenhouseIpm)' src` → no hits; re-run before implementation.
