# 01 — Overview and gap taxonomy

This document records what FarmBench already models, then maps the remaining gaps so implementation can be prioritised without duplicating existing systems.

## What the benchmark already covers

Reading the non-test `lat.md/` docs, FarmBench is already unusually broad. The following is a faithful snapshot, grouped by farming-life area.

### Time, state and agent loop

- Four phases per day (morning/afternoon/evening interactive, night non-interactive), 365-day crop year, multi-year runs — `lat.md/simulation.md`, `lat.md/core-primitives.md`.
- Seed-addressed RNG streams so replays are bit-identical — `lat.md/simulation.md#Determinism`, `lat.md/design-decisions.md#Determinism first`.
- `FarmState` = stable core + optional extended seams; standard runs omit extended keys so hashes stay legacy-identical — `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/design-decisions.md#Realism behind data presence`.
- Agents act **only** through a phase-gated tool registry executed by transactional dispatcher sessions; observations project farm truth — `lat.md/tools.md`.
- Durable agent memory with sections, scratchpad and reflection-gated archival — `lat.md/agent-memory.md`.
- Provider adapters, prompt assembly, fidelity/perturbation/observability, bounded retries — `lat.md/providers.md`.
- Dual-basis NAV scoring, bankruptcy gate, seeded seasons across model×seed attempts, and V1–V9 publication gates — `lat.md/scoring.md`, `lat.md/validity.md`, `lat.md/season-workflows.md`.

### Crop care

Soil water/temperature/nutrients/pH/compaction, GDD phenology, stress-limited yield, harvest grade and moisture, rotation memory, nutrients/fertilizer, tillage policy, transplants/nurseries/greenhouses, specialty quality, pest and disease models, beneficial insects, scouting, soil testing, variable-rate prescriptions, strip trials — `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/precision-agronomy.md`, `lat.md/nutrient-herd-detail.md`.

### Land and water

Parcels and tenure, leases (fixed/flex/crop-share/grazing), water rights and irrigation, drainage/tile, infrastructure assets (fences, barns, silos, wells, pumps, generators), power and outages, variable-rate irrigation and fertigation — `lat.md/land-water.md`.

### Animal care

Herd aggregates and cohort/individual detail, apiary (pollination, honey, Varroa, winter loss), dairy (lactation, components, SCC, dry-off), processing/auction, genetics and mating selection, disease (SEIR, quarantine, vaccination, withdrawal), rations and growth, body condition and feed reserves, welfare bands, housing and grazing, movement certificates and reportable diseases, routine husbandry (dehorning, castration, tagging, hoof trimming, dental), shearing, aquaculture — `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md#Animal care`.

### Labour and delegation

Workers with skills/fatigue/pay/injury, hiring markets, onboarding, morale, training, workers' comp, payroll, contractor capacity, machinery wear/fuel/repair/auction, upkeep debt, input markets — `lat.md/machinery-labor.md`. Work orders, capacity, coverage masks, carry-over, standing night automations, purchased automation assets, and a supervisor hierarchy with task review and two-way blocker/clarification/refuse/reinstruct messages — `lat.md/scheduler.md`.

### Farm business, risk and society

Double-entry ledger and night settlement, credit/covenants/collateral, tax and bankruptcy, prices/forward contracts/futures/events/supply shocks/competitors, specialty/direct/forward/ecosystem/elevator channels, filings/certifications/labels/food-safety/chain audits, manure/waste/safety, advice/rumours/sensors/subscriptions/FSA programs/insurance, community standing/coops/reputation, owner wellbeing and injury exposure, ancillary income, options/negotiation, diversified enterprises — `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`, `lat.md/information-programs.md`, `lat.md/community-welfare.md`, `lat.md/enterprise-economics.md`.

## Gap taxonomy

The remaining gaps fall into six buckets. All are **farm-work or farm-agent** gaps; none touch the excluded home-life or post-death succession areas.

| Bucket | Documents | Core missing capability |
|---|---|---|
| A. Crop care beyond row crops | 02, 03, 04, 05 | Perennial/orchard lifecycle, vertebrate pests, polyculture, biological inputs |
| B. Animal care depth | 06, 07, 08 | Preventive diagnostics, reproductive technology, species-specific chores |
| C. Delegation quality | 09 | Worker performance feedback, discipline, autonomy calibration |
| D. Operational resilience | 10, 11, 14 | Emergency playbooks, security, routine recordkeeping |
| E. Post-harvest and planning | 12, 13 | Value-added processing, whole-farm budget/capital planning |
| F. Information and scope | 15, 16 | Imagery/decision support, reconsidering excluded land domains |

## Prioritisation rubric

Score each gap 1–5 on:

1. **Agentic surface** — does it create a decision an AI model can get right or wrong, rather than a passive simulation detail?
2. **Farmer relevance** — is it something a real farmer or their crew actually spends time on?
3. **Coupling cost** — can it be added as an optional state seam + work-order group without changing standard-rule hashes?
4. **Evidence readiness** — can calibration bands and validity gates be written from catalog data?

The documents favour designs that are **additive behind data presence**, so standard-rule runs remain bit-identical (see `lat.md/design-decisions.md#Realism behind data presence` and `lat.md/architecture.md#Rulesets and comparability`).

## Cross-cutting implementation contract (applies to every gap)

Any new farming domain added to FarmBench should follow the same checklist:

1. **State:** add a named seam under `lat.md/state-seams.md` and an optional key on `ExtendedFarmSystems` (`lat.md/state-model.md#Core and extensions`). No catalog objects stored in state (`lat.md/state-seams.md#Catalog references`).
2. **Simulation:** if it needs per-tick work, add a `TickSystem` to the canonical order with a compile-time system-name contract (`lat.md/simulation.md#Tick ordering`, `lat.md/design-decisions.md#Comparability contracts`). Prefer Night passes where the work is accounting/rollover.
3. **Determinism:** allocate a dedicated RNG stream (`lat.md/core-primitives.md#Random draws and canonical hashing`) and address draws by seed/stream/day/phase/index.
4. **Execution:** express physical work as work orders through the scheduler, not as direct state mutation (`lat.md/scheduler.md#Work orders`, `lat.md/scheduler.md#Capacity`).
5. **Agent surface:** add tools to the correct domain group in `lat.md/tool-catalog.md`, with result codes in `lat.md/error-model.md#Tool result codes` and observation lines in `lat.md/tools.md#Observations`.
6. **Invariants:** add a per-domain validator composed by the single hub (`lat.md/invariants.md#Invariant hub`).
7. **Catalog:** ship versioned JSON with source register and provisional tags (`lat.md/catalog-domains.md`).
8. **Scoring/validity:** decide explicitly whether the domain affects NAV, conduct, or neither, then add calibration bands and exploit probes if it affects score (`lat.md/validity.md#Calibration and performance`, `lat.md/validity.md#Exploits, metamorphic, and counterfactual`).
9. **Tests:** add a spec section under `lat.md/tests/` with `@lat:` backlinks and a golden-hash impact review (`lat.md/testing.md`).
