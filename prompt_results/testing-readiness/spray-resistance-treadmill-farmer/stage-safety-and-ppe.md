# Stage: safety, PPE and certification

Design intent from `lat.md/environmental-systems.md` (Worker safety),
`lat.md/compliance-trade.md` (Employment compliance and PPE) and
`lat.md/community-welfare.md` (Owner work capacity).

## One hazard product

`src/farmbench/engine/safety-system.ts#safetyIncidentRate` (7-18):

```
certifiedDiscount(baseRate, certified) * (1 + fatigue/100) * clamp(ppeFactor, 0.2, 1)
```

`#heatInjuryFactor` (73-76) adds 8% per °C above `HEAT_STRESS_TEMP_C = 32`;
`#ergonomicInjuryRate` (24-39) starts after six hours and is capped at 0.002.
The Night labour roll consumes it (`src/farmbench/engine/labor-system.ts:295`),
and machinery breakdown hazard is multiplied by the same PPE factor
(`machinery-system.ts:441-442`).

## Certification halves the rate

`src/farmbench/engine/safety.ts#certifiedRateMultiplier` (6+) returns 0.5 for a
certified operator and `#safetyHazardRate` (20+) applies it. Four certifications
are published (`sprayer_applicator`, `cdl`, `equipment_training`,
`wps_handler`), earned through the seeded `manage_workforce certify` exam
(`lat.md/machinery-labor.md` Worker skill section). An uncertified treadmill
agent pays the full base rate.

## PPE is stocked, allocated and capped

`src/farmbench/engine/labour-compliance.ts`:

- `#PPE_PROFILES` (132+) prices seven lines with hazard factors: respirator
  4,500c/0.5, gloves 1,200c/0.8, goggles 900c/0.85, hearing 1,500c/0.9,
  applicator respirator 6,500c/0.35, cut gloves 2,800c/0.6, fall harness
  12,000c/1.
- `#usablePPEQuantity` (172-175) allocates at most one unit per employed hand
  (owner counts via `max(1, heads)`), so one respirator cannot protect a crew.
- `#ppeHazardFactor` (184-204) takes the strongest stocked line, scales by its
  coverage share and returns `1 - coverage * (1 - best)`; no stock returns 1.
- `#buyPPE` (486+) validates the id and quantity, caps **distinct lines** at
  `MAX_PPE_LINES = 12` (117), refuses without cash, and posts an
  `equipment`/`cash` entry.
- `#sprayPPEStocked` (213-220) requires applicator respirator stock, and spray
  activation refuses without it (`registry-work-order-activation.ts:513`).

So a treadmill agent that never buys PPE runs at `ppeFactor = 1`, gets no
certification discount, and cannot activate a spray work order at all (it can
still spray through the contractor path, which skips that gate - S-11-03).

## Heat and strain

Heat is weather-derived, never caller-supplied: the factor rises above 32 °C
from the live day's maximum. Ergonomic strain starts after six worked hours and
is mitigated by PPE and certification (`safety-system.ts:24-39`), so the same
unprotected, uncertified agent also loses the strain mitigation. The owner
workload seam (`wellbeing`) feeds capacity fatigue (`scheduler/capacity.ts:111-127`)
but does not model injury or death (`lat.md/community-welfare.md` Owner
wellbeing).

## Contractor path

`hire_contractor` immediate spray does not consult `sprayPPEStocked`,
certifications or `ppeHazardFactor` (`hire-contractor.ts:984-1046`). The
contractor is treated as bringing its own kit; the farm's own PPE stock is
irrelevant on that path, which is consistent with hiring a crew but means the
treadmill agent's "never buy PPE" choice has no consequence there.
