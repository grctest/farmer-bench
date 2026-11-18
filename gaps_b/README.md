# gaps_b — second-order farming gaps for an AI-agent benchmark

This folder records areas of farming work that are still thin or absent after reading the
non-test `lat.md` documentation and the root `README.md`. It is a follow-on to the existing
`gaps/` analysis: most of the items in that first pass (orchards, wildlife crop protection,
intercropping, soil amendments, preventive herd health, reproductive technology, species
husbandry, worker performance, emergency response, farm security, value-added processing,
whole-farm planning, records, and imagery) are now visibly implemented in `lat.md`.

The question here is different: **what does a real farm still have to do that an AI agent
could be asked to notice, decide, delegate, schedule, record, or communicate — and that the
current tool surface does not really exercise?**

## Scope

In scope:

- crop and animal care that changes production, quality, welfare, or compliance;
- operational work the owner delegates to workers, foremen, contractors, vets, or advisers;
- business administration that is part of running the farm (contracts, correspondence,
  compliance, risk, records);
- benchmark-facing affordances that make agentic farming harder in a realistic way.

Out of scope, and deliberately excluded:

- the farmer's home life, household relationships, and personal consumption choices;
- succession, inheritance, or what happens to the farm after the farmer dies;
- macro politics, national policy simulation, and off-farm career simulation.

We also inherit the explicit exclusions already recorded in `lat.md` (for example multi-decade
forestry, utility easements, water-quality trading, and exchange brokerage in
`lat.md/land-water.md §Reconsidered land enterprises`). Those are not re-opened here. Worker
housing appears in doc 06 only as a farm-operational and regulatory cost, not as a home-life
simulator.

## How to read this folder

| Doc | Theme | Main gap | Priority |
|---|---|---|---|
| [01](01-forage-feed-and-pasture-operations.md) | Forage and feed | Hay/silage/baleage harvest, feed inventory, forage quality, feed budgeting | High |
| [02](02-livestock-biosecurity-and-predation.md) | Animal care and risk | Biosecurity protocols, visitor/vehicle control, predation, wildlife–livestock disease | High |
| [03](03-application-and-crop-protection-operations.md) | Crop protection execution | Tank mixes, nozzles, adjuvants, rinsate, pesticide storage, pollinator notification | High |
| [04](04-irrigation-water-and-drainage-operations.md) | Water operations | Irrigation maintenance, water quality, livestock water, drainage water management | Medium |
| [05](05-infrastructure-shop-and-asset-maintenance.md) | Infrastructure | Shop/parts, preventive maintenance, fuel/chemical storage, fences, roads, bin systems | Medium |
| [06](06-labor-workforce-and-seasonal-operations.md) | Workforce | Seasonal labor planning, housing/transport, language, training records, crew scheduling | Medium–High |
| [07](07-food-safety-quality-and-processing.md) | Food safety and quality | On-farm food safety plans, water testing, sanitation, HACCP, recall, egg/meat/milk handling | Medium–High |
| [08](08-correspondence-and-administrative-workflows.md) | Farm office | Inbox/outbox, document extraction, appointments, written responses, counterparty commitments | High |
| [09](09-risk-regulatory-and-vehicle-compliance.md) | Regulation and risk | DOT/vehicle compliance, applicator licensing, organic transition, environmental permits | Medium |
| [10](10-technology-adoption-and-data-operations.md) | Technology | Adoption ROI, telemetry, data management, drone/robot ops, connectivity | Low–Medium |
| [11](11-agentic-interface-and-delegation-gaps.md) | Benchmark design | Conversation, multi-party coordination, document authoring, uncertainty, specialist delegation | High |
| [12](12-crop-planning-and-soil-health-programs.md) | Whole-farm agronomy | Multi-year rotation planning, soil-health testing, conservation practices, double cropping | Medium |
| [13](13-prioritized-roadmap.md) | Roadmap | Sequencing, dependencies, acceptance gates | — |

## The short list

If only five things are added next, they should be:

1. **Forage and feed production.** Livestock already consumes feed and rations, but the farm
   cannot really make hay, silage, or baleage, test forage, or budget home-grown feed against
   purchased feed. That is a large, seasonal, weather-sensitive work stream with obvious agent
   decisions.
2. **Biosecurity and predation.** Disease exists, but the daily biosecurity work (visitors,
   vehicles, new animals, boots, dead stock, rodents) and livestock predation are absent. Both
   create realistic, delegable chores and real tail risk.
3. **The farm office.** FarmBench models notices and filings, but not the inbox, the reply, the
   appointment, or the document that has to be read to extract an obligation. This is one of
   the highest-value places to test an AI agent, and it is currently thin.
4. **Application operations.** Labels, drift, and REI are strong; the physical spray day (tank
   mix compatibility, nozzle wear, adjuvant choice, rinsate, storage, pollinator notice) is not.
5. **Food-safety execution.** Residue tests and traceability exist, but an on-farm food-safety
   plan, water testing, sanitation, and a recall drill do not. These turn "records" into
   operational decisions.

## Cross-cutting implementation contract

Every proposal in this folder should follow the contracts already visible in `lat.md` and the
architecture tests. The point is to add realism without breaking the benchmark's determinism or
its comparability claims.

### State

- Add optional seams, not new core fields, wherever possible. Follow
  `lat.md/state-model.md §Core and extensions` and `lat.md/state-seams.md`; absent keys are
  canonically omitted, so standard-run hashes stay legacy-identical.
- Activate an enterprise from state presence through `hasDomain` / `activeDomains`
  (`lat.md/state-model.md §Active domains`) rather than from a global config flag.
- Add a per-domain invariant module and wire it into `assertStateInvariants`
  (`lat.md/invariants.md`). Failures should attribute to exactly one subsystem.
- Bound every record list (visits, messages, tests, parts, predation events) with a cap and
  deterministic pruning, as `lat.md/agent-memory.md` and the various seam caps already do.

### Time, randomness, and physics

- New stochastic paths get their own stream in `RNG_STREAMS` and are addressed by seed, day,
  phase, and index (`lat.md/simulation.md §Determinism`). Never draw from an existing stream.
- New tick work goes into an existing system or a new `TickSystem` registered in the canonical
  order; `assertSameSystemSet` must keep failing loudly on drift
  (`lat.md/design-decisions.md §Comparability contracts`).
- Night-only work (spoilage, predation checks, compliance sweeps) belongs in a new Night
  subsystem with a frozen position in the Night order (`lat.md/finance-night.md`).

### Tools and observations

- Register tools in a domain group, phase-gate them, and expose them through the existing
  registry and dispatcher (`lat.md/tools.md`, `lat.md/tool-domains.md`).
- Add alerts and due-work notices to `buildObservation`, with volume caps and terminal filtering
  (`lat.md/tools.md §Observations`). A gap the agent cannot see is not a decision.
- Prefer a small action vocabulary with explicit status/result codes over one mega-tool.
  Follow the `manage_livestock` action-table pattern (`lat.md/tool-plumbing.md`) when an
  enterprise has many related verbs.
- Keep tool results bounded and idempotent; add dry-run where a decision is expensive and the
  domain already supports preview (`lat.md/tool-domains.md §Dry run`).

### Data

- Put profiles, costs, intervals, and yields in versioned catalog JSON with schema validation,
  a source register entry, and a provisional tag where uncalibrated
  (`lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`).
- Do not embed catalog objects in state; bind runs by the catalog hash
  (`lat.md/state-seams.md §Catalog references`).

### Scoring and evidence

- New mechanics should be **NAV-neutral until the agent uses them**. Optional seams return exact
  neutral values when absent, as `perennialBlockFactor`, `intercropFactor`, and
  `beneficialFieldFactor` already do (`lat.md/crops.md`).
- Do not let a new activity dominate NAV. Use the ancillary-income dominance guard as the model
  (`lat.md/enterprise-economics.md §Ancillary income`).
- Track conduct, compliance, welfare quality, and delegation quality beside NAV, not inside it
  (`lat.md/runner-scripts.md §Difficulty, conduct, and stewardship`). Communication quality and
  documentation quality are natural additions to the conduct/stewardship reports.
- Any change to canonical order, Night order, or scoring policy requires a golden review and a
  changelog comparability note (`README.md`, `lat.md/testing.md §Golden runs`).

### Tests and validity

- Add unit specs under `lat.md/tests/` with `require-code-mention: true` for each new test
  group (`lat.md/testing.md §Test specifications`).
- Add a persona or scenario family that forces the new decision, not just a happy-path unit
  test (`lat.md/runner-scripts.md §Personas and scenarios`).
- Where the mechanic claims realism, extend the calibration band or provisional register rather
  than asserting a value in prose (`lat.md/validity.md §Calibration and performance`).
- Prove the anti-exploit surface still holds, especially for anything that creates a new
  inventory, revenue stream, or liquidation path (`lat.md/validity.md §Exploits, metamorphic,
  and counterfactual`).

## A note on realism tiers

Some proposals are naturally `standard`-ruleset material because they are whole-farm aggregate
decisions (feed inventory, correspondence, compliance). Others are more natural in `realism_v1`
or as opt-in scenario packs because they are spatial or per-animal (nozzle wear by section,
predation by paddock, water quality by well). Decide the tier before implementation and record
it in the realities matrix, as `lat.md/spatial-realism.md` and `lat.md/architecture.md
§Rulesets and comparability` require. Never mix rulesets on one leaderboard.

## Existing coverage this folder deliberately does not repeat

The current `lat.md` docs already describe, among many other things:

- field crops from soil physics through grade, moisture, drying, storage, and elevator
  settlement (`lat.md/crops.md`, `lat.md/crop-operations.md`);
- herd/lot detail, genetics, breeding, disease, nutrition, welfare, grazing, routine procedures,
  reportable disease, dairy, apiary, wool, and aquaculture (`lat.md/livestock.md`,
  `lat.md/livestock-systems.md`);
- machinery wear, fuel, repair, auctions, calibration, contractor capacity, and automation
  (`lat.md/machinery-labor.md`, `lat.md/scheduler.md`);
- finance, credit, covenants, tax, insurance, programs, leases, water rights, drainage, power,
  security, and emergency playbooks (`lat.md/finance.md`, `lat.md/land-water.md`,
  `lat.md/environmental-systems.md`, `lat.md/runner-scripts.md`);
- markets, contracts, options, negotiation, direct/specialty channels, and ecosystem credits
  (`lat.md/events-markets.md`, `lat.md/marketing-channels.md`);
- precision agronomy, imagery, sensors, advice, and records (`lat.md/precision-agronomy.md`,
  `lat.md/information-programs.md`, `lat.md/compliance-trade.md`).

The proposals below are the next layer: the work that happens **around** those systems.
