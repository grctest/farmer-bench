# Gate 4 — Propagating

**Verdict: pass to protected herds and disease/liability; neighbour predation spread is a documented gap (source-verified).**

| From | To | Mechanism | Source |
|---|---|---|---|
| Dog walk freshness / health / yard | every protected herd assigned to it | `assignedGuardianReduction` is read per protected herd inside `predationRisk`; the dog's own herd earns nothing from the assignment | `predation.ts#assignedGuardianReduction`, `#predationRisk` (:414-421) |
| Dead dog | protected herds | head 0 → contribution 0; the kill path clears the walk stamp immediately | `predation.ts#advancePredationNight` (:976-985); `species-husbandry.ts#withoutGuardianWalkStamp` |
| Lost deterrence | protected sheep/swine flocks | higher nightly kill probability → head loss, injuries, carcass attractance | `predation.ts#advancePredationNight` |
| Uncollected carcasses | disease and predators | `+0.1` attractance each (max 0.5); `predationIntroductionMultiplier` raises disease introduction | `predation.ts#uncollectedCarcassCount`, `#predationIntroductionMultiplier` |
| Bite incident | owner cash/ledger | liability posts losses/cash | `wellbeing-system.ts#postGuardianDogLiability` |
| Owner workload | dog handling | owner fatigue/stress from `advanceOwnerWellbeing`; handling contacts raise bite probability | `wellbeing-system.ts#advanceOwnerWellbeing`, `#guardianDogBiteProbability` |

Limits: predation is per herd; there is no premises-level predator pressure, so losses do not propagate to a neighbour's herd unless they share a guardian id or a disease vector. This is recorded as GD-07 rather than invented. Evidence class: source-verified; no runtime probe.
