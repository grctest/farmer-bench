# Gate 3 — Progressive and bounded

**Verdict: pass (source-verified).**

| Quantity | Growth | Clamp / cap | Source |
|---|---|---|---|
| Walk deterrence | `0.55 × freshness × headFactor × healthFactor` | freshness linear over 30 days; health floor 40, full at +30; head clamped 0..1 | `species-husbandry.ts#guardianWalkReduction` (:590-634) |
| Guardian combination | multiplicative `1-(1-r1)(1-r2)…` | assignment ids capped at `MAX_GUARDIAN_HERDS = 4` | `predation.ts#assignedGuardianReduction` (:276-298) |
| Control efficacy | `efficacy × condition × max(0.3, 1-age/730)` | age floor 0.3 after 730 days | `predation.ts#controlEfficacy` (:352-364) |
| Predation risk | seasonal pressure × (1-reduction) × carcass × attractant × hygiene | `≤ 0.2`/night | `predation.ts#predationRisk` (:372-438) |
| Predation events | one per event | `MAX_PREDATION_EVENTS = 24` | `predation.ts#MAX_PREDATION_EVENTS` |
| Carcass attractance | `+0.1` per uncollected | `+0.5` max | `predation.ts#predationRisk` (:425) |
| Barn hygiene | `-1.5` bedding/night, pests `+1` on 30% nights | bedding floor 40, pests cap 8 | `predation.ts#advancePredationNight` (:905-919) |
| Bite probability | disposition multiplier over contacts | `[0, 0.05]` | `wellbeing-system.ts#guardianDogBiteProbability` (:227-244) |
| Bite liability | `bites × flat` | `GUARDIAN_DOG_LIABILITY_CAP_CENTS` | `wellbeing-system.ts#guardianDogLiabilityCents` (:251-259) |
| Care health penalty | per stale day | feed ≤2, water ≤3, bedding 0.25, vet 0.5 | `care.ts#careStatus` |
| Mortality debt | fractional | `[-0.999, 0.999]` | `livestock-tick-helpers.ts#settleMortality` |

No instant reset or unbounded integer was found. Evidence class: source-verified; no seeded run.
