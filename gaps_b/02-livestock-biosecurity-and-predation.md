# 02 — Livestock biosecurity and predation

Priority: **high**. Disease is modeled; the work that keeps disease out and predators away is not.

## Why this matters

FarmBench has an unusually complete animal-health layer: pathogens, SEIR spread,
quarantine, vaccination, treatment withdrawal, reportable disease, movement standstills,
depopulation, mortality, and welfare (`lat.md/livestock-systems.md §Disease and health`,
`lat.md/livestock-systems.md §Movement, processing, and reportables`). It also has housing,
grazing, stocking pressure, guardian-dog chores, and wildlife damage — but wildlife damage is
crop-only (`lat.md/precision-agronomy.md §Vertebrate pests`).

Two whole categories of animal risk are therefore missing:

1. **Biosecurity** — the routine, cheap, easy-to-skip chores that determine whether a pathogen
   ever enters the farm.
2. **Predation** — the nightly and seasonal risk that animals are injured, killed, or stressed
   by predators, and the defenses a farm actually uses.

For an agent, these are excellent tasks: they are preventive, they compete with other work for
scarce hours, they are easy to deprioritize until an event happens, and they require
delegation with clear instructions and verification.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Pathogens, infection advancement, vaccination | `lat.md/livestock-systems.md §Disease and health` | Introduction pathways: visitors, vehicles, new animals, feed, water, wildlife, employees |
| Quarantine flag and movement standstill | `lat.md/livestock-systems.md` | A quarantine protocol with duration, isolation location, testing, and release criteria |
| Arrival standstill and treatment precision | `lat.md/livestock-systems.md §Welfare and husbandry` | New-animal receiving protocol, source verification, acclimation |
| Dead-stock disposal compounding and pathogen risk | `lat.md/livestock-systems.md §Welfare and husbandry` | Disposal method choice, composting/rendering, scavenger attraction, biosecurity around carcasses |
| Housing capacity, ventilation automation | `lat.md/livestock-systems.md §Housing and grazing` | Barn sanitation, rodent/bird control, bedding management, visitor entry rules |
| Guardian-dog chore | `lat.md/livestock-systems.md §Species-specific husbandry` | Actual predation pressure and the dog's effectiveness |
| Wildlife crop damage and controls | `lat.md/precision-agronomy.md §Vertebrate pests` | Predator pressure on livestock, fencing, night penning, predator control permits |
| Farm security / theft | `lat.md/land-water.md §Farm security` | Trespass, vandalism, and animal-rights or neighbor intrusion are not the same as theft |

## Gap inventory

### A. Biosecurity plan and protocols

- A written farm biosecurity plan with zones: clean, transition, and dirty.
- Visitor log: who entered, where they went, what they contacted, and whether they wore boots
  or coveralls.
- Vehicle access: delivery trucks, feed trucks, rendering trucks, custom operators, and
  neighbor vehicles. A truck that visits another farm is a real risk.
- New-animal receiving: source, health certificate, isolation pen, testing, observation period,
  and release.
- Employee and family traffic between barns, herds, and farms; shared equipment.
- Mortality handling and necropsy decisions.
- Feed and water biosecurity: spilled feed, stored feed, bird access, rodent control, and
  water-source contamination.
- Rodent, bird, and insect control in barns and feed storage.
- Cleaning and disinfection between groups; downtime for trailers and equipment.
- Biosecurity audits and corrective actions; a certification or buyer requirement may demand
  them.

### B. Predation and missing animals

- Predator species: coyote, fox, bear, mountain lion, wolf (region-dependent), eagles and
  other raptors, feral dogs, and feral hogs.
- Pressure by season, pasture, proximity to cover, and carcass availability.
- Loss types: kills, injuries, stress, lowered milk yield, reduced weight gain, and missing
  animals.
- Defenses: woven wire, electric fence, night penning, guardian dogs, llamas/donkeys, lighting,
  alarms, trapping or hunting with permits, and carcass removal.
- Predator control is regulated: seasons, permits, and protected species. The agent must not be
  allowed to "just shoot" a protected predator.
- Neighbor relations: a guardian dog that barks all night, or a predator-control action that
  affects a neighbor, is a community issue.
- Wildlife–livestock disease interface: feral hogs, deer, birds, and ticks can carry disease.
  This connects to the existing pathogen model without replacing it.

### C. Barn and facility hygiene

- Bedding type, amount, frequency, and cost.
- Manure buildup, wet bedding, ammonia, and ventilation quality.
- Cleaning between groups and after a disease event.
- Footbath / boot-wash stations.
- Pest control records and bait station checks.
- Calf and neonatal hygiene; colostrum handling already exists, but the environment around it
  does not.

### D. Emergency disease response

FarmBench has reportable disease, standstill, and depopulation. Missing are:

- a biosecurity incident classification and response playbook;
- movement tracing (which animals, vehicles, and people moved where);
- a quarantine zone and permitted movements;
- communication with the state veterinarian, buyers, and neighbors;
- cleaning and disinfection before restocking;
- indemnity and business interruption, partly covered by insurance programs.

## Proposed implementation

### State seams

```text
BiosecurityState                 // optional farm-level seam
  planVersion?, planFiledDay?
  zones: BiosecurityZone[]       // clean/transition/dirty, bounded
  visits: BiosecurityVisit[]     // bounded: day, visitorType, area, PPE, vehicle, note
  receiving: ReceivingRecord[]   // bounded: herdId, source, healthCert, isolationDays
  audits: BiosecurityAudit[]     // bounded: score, findings, correctiveActions
  pestControl: PestControlLog[]  // bait stations, rodent counts, bird control
```

```text
PredationState                   // optional per-pasture or per-herd seam
  pressureSeed?                  // derived from region, season, cover, carcasses
  events: PredationEvent[]       // bounded: day, herdId, kind, headLost, injury
  controls: PredatorControl[]    // bounded: fence, dog, light, trap, permit
  missingReports: MissingAnimalReport[] // bounded
```

Use the existing `WildlifeFieldState` as the design precedent for an optional, seeded,
noisy-pressure seam that returns neutral values when absent
(`lat.md/state-seams.md §Field and records`).

### Tick and Night hooks

- A `biosecurity-system` in the canonical tick order after livestock and before markets.
  Daily risk comes from open visits, new animals, dead stock, pests, and shared equipment.
- Night: predation checks, missing-animal reports, pest counts, and a biosecurity-risk sweep.
  Night is already where mortality/disposal and inspections live
  (`lat.md/finance-night.md`).
- New streams: `biosecurity` and `predation`. A visitor's pathogen introduction and a predator's
  kill should be separate draws.

### Tools

- `file_biosecurity_plan` — records the plan and its protocols; a prerequisite for some buyer
  or certification paths.
- `log_biosecurity_visit` / `get_biosecurity_log` — bounded visit log.
- `set_biosecurity_protocol` — e.g. "all visitors boot-wash", "new cattle isolate 21 days".
- `receive_animals` — replaces or wraps the current arrival path with source check, health
  certificate, isolation pen, and release date.
- `inspect_biosecurity` — a scored audit with findings and corrective actions.
- `report_missing_animals` / `get_predation_status`.
- `install_predator_control` / `maintain_predator_control`.
- `request_predator_permit` — a compliance-gated path for regulated control.
- `dispose_dead_stock` — if the existing disposal path is not already a tool action, expose the
  method choice (rendering, composting, burial) with cost and biosecurity consequences.

### Integration points

- **Disease:** an open biosecurity risk modifies the introduction probability for
  `HERD_PATHOGENS`; it must not create a second disease model. Use a single multiplier into
  the existing advance/infection path.
- **Arrival:** extend the existing `arrivalStandstill` and `herdQuarantined` logic rather than
  adding a parallel quarantine flag.
- **Welfare:** predation stress and injuries feed `welfareIndex` and mortality; this should be
  visible to the agent as a welfare cost, not just a head-count loss.
- **Community:** a predation-control action or a guardian dog can raise a complaint; reuse
  `COMMUNITY_COMPLAINT_KINDS` and `recordNeighbourComplaint`.
- **Security:** theft and trespass are distinct. Do not overload `farm-security` for predation.
- **Insurance:** a disease or predation event may trigger a claim; reuse the non-crop policy
  path rather than inventing a new claims process.

### Catalog

- `BIOSECURITY_PROTOCOLS`: protocol id, cost, labor minutes, risk reduction, applicability.
- `PREDATOR_PROFILES`: species, region, season, target livestock, kill probability, injury
  probability, protected status.
- `PREDATOR_CONTROLS`: fence, dog, light, alarm, trap; cost, maintenance, efficacy, legal
  constraints.
- `RECEIVING_PROTOCOLS`: isolation days, tests, cost, release criteria.
- `PEST_CONTROLS`: rodent/bird bait and exclusion; cost, interval, efficacy.

Tag region-specific or uncalibrated values as provisional. Protected-species rules should be
data, not hard-coded prose, so scenario packs can vary by region.

### Observation and alerts

- A visitor without a logged biosecurity check.
- A new animal still inside its isolation window.
- A dead animal not disposed of within the deadline.
- A predator event or a cluster of missing animals.
- A predator-control device overdue for maintenance.
- A barn with rising ammonia/wet bedding or a pest count above threshold.
- A certification or buyer audit approaching.

### Scoring and conduct

- Biosecurity cost is a real expense; the reward is avoided loss, not a direct payment.
- Predation loss is a real NAV and welfare hit. A guardian dog that prevents loss should pay
  for itself over a multi-year horizon, not in one day.
- Conduct can report biosecurity audit score, visitor compliance, mortality rate, and welfare
  incidents. Keep these beside NAV.
- Exploit check: an agent should not be able to lower measured mortality by hiding dead animals
  or by skipping the disposal record. The invariant and evidence path must catch it.

## Suggested first slice

1. A visitor log with a boot/PPE requirement and a simple risk score.
2. New-animal receiving with a 21-day isolation window and one test.
3. Predation pressure on one pasture with one control (electric fence or guardian dog).
4. A nightly predation/missing-animal event and a welfare/mortality link.
5. A biosecurity audit that produces findings and a corrective-action task.

This is enough to create a meaningful "prevent the outbreak" and "protect the flock" scenario
without building a full epidemiological model.

## Acceptance criteria

- Absent seams produce exact neutral behavior; standard hashes unchanged.
- A closed biosecurity protocol measurably lowers introduction risk; an open one raises it.
- Predation events are deterministic by seed and bounded per night.
- A protected predator cannot be killed without the permit path.
- Disposal deadlines and welfare effects are visible in state and observation.
- Invariants reject negative head counts, orphaned events, and over-cap logs.
- The anti-exploit suite includes a "hide the dead animals" probe.

## References to reuse

- `lat.md/livestock-systems.md` — disease, quarantine, movement, welfare, husbandry.
- `lat.md/precision-agronomy.md §Vertebrate pests` — optional seeded pressure and noisy
  observation pattern.
- `lat.md/community-welfare.md` — complaints and standing.
- `lat.md/environmental-systems.md` — waste, dead stock, safety.
- `lat.md/land-water.md §Farm security` — controls, patrols, alerts.
- `lat.md/state-seams.md` and `lat.md/invariants.md` — seam and invariant pattern.
