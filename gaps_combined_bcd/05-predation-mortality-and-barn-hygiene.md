# 05 — Predation, dead-stock disposal, and barn hygiene

**Priority: P0** · Merged from: gaps_b/02 (minus people/vehicle biosecurity) + gaps_c/03 (bedding/ventilation, mortality method)

Disease is modeled in depth, but two categories of daily animal risk are absent:
**predation** (nightly, seasonal losses and the defenses farms actually deploy) and the
**hygiene work** around the animals — bedding, ventilation care, and rodent/bird control.
One adjacent decision is also missing: choosing *how* dead stock is disposed of, which
feeds both pathogen risk and predator attraction. Per the combined-plan exclusions, all
people/vehicle biosecurity (visitor logs, boot wash, truck disinfection) is out of scope.

## Why it matters

These are preventive, delegable chores that compete for scarce hours, are easy to
deprioritize until an event lands, and require delegation with clear instructions and
verification. Predation loss is a real NAV and welfare hit; a guardian animal should pay
for itself over a horizon, not in a day. Undisposed or badly disposed dead stock already
compounds nightly — the missing piece is the farmer's *choice* of method and its
consequences.

## What exists today (do not rebuild)

- Pathogens, SEIR detail, quarantine, vaccination, treatment, withdrawal, reportables,
  standstills, depopulation (`lat.md/livestock-systems.md` §Disease and health, §Movement,
  processing, and reportables).
- Dead-stock disposal compounding with pathogen outbreak risk and arrival standstills
  (`lat.md/livestock-systems.md` §Welfare and husbandry); disposal deadlines in the waste
  system (`lat.md/environmental-systems.md` §Waste handling).
- Guardian-dog walks as a species chore (`lat.md/livestock-systems.md` §Species-specific
  husbandry) — but with no predation pressure to be effective against.
- Wildlife crop damage and controls (`lat.md/precision-agronomy.md` §Vertebrate pests) —
  the optional seeded-pressure design precedent; currently crop-only.
- Housing kinds, capacity, stocking pressure, ventilation automation
  (`lat.md/livestock-systems.md` §Housing and grazing; `lat.md/scheduler.md` §Capital
  automation); welfare index and premiums (`lat.md/livestock-systems.md` §Welfare and
  husbandry).
- Feed-hazard health factor for contaminated rations (`lat.md/nutrient-herd-detail.md`
  §Body condition and hazards).
- Community complaints with kinds including `crop_damage`
  (`lat.md/community-welfare.md` §Community standing).

## What to build

### Predation

- `PREDATOR_PROFILES` catalog: species (coyote, fox, raptor, feral dog — region-dependent),
  season windows, target livestock, kill/injury probability bands, protected status.
- Optional per-pasture `predation` seam modeled on `WildlifeFieldState`: seeded nightly
  pressure on a new `predation` stream (seasonal, weighted by cover proximity and carcass
  availability — undisposed dead stock *raises* pressure, closing the loop with disposal),
  bounded event records (kills, injuries, stress), missing-animal reports.
- Controls: woven/electric fence, night penning (an Evening chore — pen the flock before
  the non-interactive Night tick), guardian animals (dog, llama, donkey — the existing
  guardian-dog chore gains real efficacy), lighting, trapping/hunting behind a permit gate
  for protected species. The agent must not be able to "just shoot" a protected predator.
- Effects: head loss through existing mortality, injuries and stress through
  `welfareIndex`, milk-yield/weight-gain dips through existing production paths.
- Community: a barking guardian dog or a control action near a boundary raises a
  complaint through `recordNeighbourComplaint` — reuse the existing kinds rather than
  inventing new ones.

### Dead-stock disposal method

`dispose_dead_stock` with method `render|compost|bury|incinerate`: cost, capacity,
seeded complication rolls, scavenger-attraction effect on predation pressure, and
pathogen-risk interaction with the existing `disposalCompoundCharge` clock. Method choice
is an animal-husbandry and economics decision, not paperwork.

### Barn hygiene

- Bedding records per herd: kind, amount, frequency, cost. Wet/low bedding and rising
  ammonia lower the welfare index and raise disease susceptibility through a bounded
  multiplier into the *existing* disease/housing paths — no second disease model.
- Ventilation care as manual chores (curtain/fan/thermostat checks) complementing the
  automation assets: a failed or unattended ventilation chore in cold/humid weather is a
  fast poultry/dairy welfare event beyond the static housing bands.
- Cleaning-and-disinfection between groups: a priced chore that resets an
  `ammonia/pathogen-load` accumulator between batches or after a disease event.
- Rodent/bird control: bait stations and exclusion with interval checks; pests consume and
  contaminate stored feed (linking to the forage inventory in doc 01) through the existing
  `feedHazardTrigger` path.

### Optional: incoming-animal isolation

A light, animal-side extension of the existing arrival path: an isolation pen with a
21–30 day window and release criteria wired into the existing `arrivalStandstill` /
`herdQuarantined` flags — a husbandry decision, not a people/vehicle biosecurity program.

### Wildlife–livestock disease interface

Where regionally enabled, feral hogs/deer/birds raise the introduction probability for
existing `HERD_PATHOGENS` through a single multiplier into the existing advance/infection
path — never a second epidemiology.

### Tools

`install_predator_control`, `maintain_predator_control`, `request_predator_permit`,
`report_missing_animals`, `get_predation_status`, `dispose_dead_stock`,
`replace_bedding`, `check_ventilation`, `service_bait_stations`, `clean_and_disinfect`.
Action-table where the verbs cluster.

### Prevention payoff (revision addendum, doc 15 rule 25)

- Primary mechanism: **short feedback loop**. Nightly predation rolls and bedding/ventilation
  welfare drift act within days; dead-stock disposal choice changes predation pressure
  immediately, so mitigation is tested within one season.
- Secondary: a welfare/disposal-discipline conduct signal (deadline misses, method choice,
  uncovered pen checks) beside NAV, and a "protect the flock" scenario with enough pressure
  that a maintained control pays for itself within the horizon.

## Out of scope here

Visitor/vehicle logs and people/vehicle biosecurity of any kind (excluded); written
biosecurity plans and audits (paperwork); necropsy/biosecurity incident classification
(beyond the disposal method above); heat detection and reproductive-fluid storage
(excluded).

## First slice

1. One predator on one pasture with seeded nightly pressure and one control (electric
   fence or guardian dog with real efficacy).
2. `dispose_dead_stock` with render/compost/bury and the carcass→pressure feedback.
3. Bedding and ventilation chores feeding the welfare index.
4. One bait-station check linking to stored-feed contamination.
5. Personas: "protect the lambing flock" and "prevent the outbreak from one purchased
   animal".

## Agent test

"Lambing on pasture: coyote pressure rising through the season. Choose fencing, night
   penning, or a guardian animal within budget; dispose of a stillborn correctly so it does
   not bait predators; keep bedding and ventilation through a cold snap; a neighbor
   complains about the dog — respond without losing the flock."

## Acceptance criteria

- Absent seams: exact neutral behavior; standard hashes unchanged.
- Predation events are deterministic by seed, bounded per night, and reduced
   measurably by active, maintained controls.
- A protected predator cannot be lethally controlled without the permit path.
- Disposal choice changes cost, pathogen risk, and predation pressure deterministically.
- Invariants reject negative head counts, orphaned events, and over-cap logs.
- An exploit probe covers "hide the dead animals" (skipping disposal must not lower
   measured mortality).
- **Benchmark discrimination (doc 15 rule 26):** a persona or ablation shows the preventive
  decision beats passive play in expectation over the seed set, reported beside NAV.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/precision-agronomy.md` §Vertebrate pests | Optional seeded-pressure seam design to mirror |
| `lat.md/livestock-systems.md` §Welfare and husbandry | Disposal compounding, welfare index, dystocia |
| `lat.md/livestock-systems.md` §Disease and health | The single pathogen model to modulate |
| `lat.md/community-welfare.md` §Community standing | Complaint kinds and standing |
| `lat.md/environmental-systems.md` §Waste handling | Disposal deadlines and penalties |
| `lat.md/nutrient-herd-detail.md` §Body condition and hazards | `feedHazardTrigger` for pest-contaminated feed |

**Absence check**: `rg '(predat|guardianLlama|nightPenn|dispose_dead|beddingDepth|ammonia)' src` → predator/bedding absent (wildlife is crop-only per gaps_b/02); re-run before implementation.
