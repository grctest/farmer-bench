# Gate 3 - Progressive and bounded

Mortality, health decline and stalled growth must worsen under clamped rates,
with no instant reset and no unbounded integer.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Night-only settlement (no direct tool); the readable consequences are `get_fish_pond_status` and the `POND_*` notices. Paid levers are `manage_fish_pond`. |
| Registration and availability predicate | `createAquacultureSystem` is unconditional; `advanceAquacultureNight` returns early unless the phase is `night` and a pond is stocked (`animal-enterprises.ts:816-822`). |
| Handler | No tool handler; engine tick only. |
| Engine mutation | `advanceAquacultureNight` (811-1095). |
| Scheduler/Night caller | Aquaculture TickSystem in `createStandardSystems` (`systems.ts:116-126, 141`). |
| Persisted state | `fingerlings`, `healthPct`, `survivalPct`, `growthDays`, `oxygenPct`, `diseasePressurePct`, `waterShortagePct`, `waterDeliveredLToday`, structure `condition`, `notices`, `ledger`. |
| Observation/alert | `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`, `POND_HARVEST_READY` (1033-1079); status `survivalPct/healthPct/oxygenPct/diseasePressurePct/growthDays/daysPastMaturity/lateHarvestMortalityEstimatePct`. |
| Recovery action | Care, ration correction, aerate, treat, repair. |
| Buyer/disposal gate | None in the rate itself; mortality disposal posts `losses/cash`. |
| Ledger/NAV settlement | `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` (5c) per integer death; structure condition write-down priced by NAV. |
| Exact source symbols | `FISH_DAILY_MORTALITY_RATE` (139), `POND_MASS_MORTALITY_SHARE` (132), `advanceAquacultureNight` (811-1095), `fishPondStatus` (376-424), `POND_GRADE_READOUT` alert (`observe-alerts.ts:1940-1957`). |
| Evidence class | source-verified. |

## Rate derivation

- Stress (`animal-enterprises.ts:902-906`):
  `(100-healthPct)/100 + (hotDry ? 0.5 : 0) + resourceStress*0.5 + diseaseStress`.
- `resourceStress = min(1, waterShortage + (ration === 'over' ? 0.2 : 0))`
  (883-886); `diseaseStress = min(1, diseasePressurePct/100)` (887-890).
- Mortality `= 0.005 * (1 + stress)` (907). Worst case
  `stress = 0.7 + 0.5 + 0.5 + 1 = 2.7`, so the nightly death share is capped at
  `0.005 * 3.7 = 1.85%` by construction (health floor 30, clamped stressors).
- `survivalPct = clamp(previous * (1 - mortality), 40, 100)` (909-912);
  `fingerlings` is reduced by the same ratio and rounded once (913-920).
  Once survival reaches 40 no further fish die, so cumulative loss is bounded
  at 60%.
- Health is clamped `[30, 100]` (891-901); care adds 10 (1484) and a recent
  visit adds 3 at Night, a neglected night subtracts 2, `over` subtracts 3,
  and water/disease stress subtract.
- Growth adds 1/night (`0.5` under ration `under`) only while
  `healthPct >= 50`, capped at 120 (923-927); a pond below 50 health stalls.
- Structure wear is `clamp(2 + round((100-health)/25) + round(shortage/50), 0, 10)`
  per stocked night (999-1005), so condition is monotone and bounded at 0.

## Dead branch: mass mortality is unreachable

`POND_MASS_MORTALITY_SHARE` is `0.5` (line 132) and the branch fires when
`deaths / openedWith >= 0.5` (1061-1067). The maximum single-night death share
is 1.85%, so the branch, the second `POND_MORTALITY` notice and the
`worstNightDeaths*` stamp can never trigger from the live rate. Recorded as
FB-FISH-11.

## Late-harvest estimate

`fishPondStatus.lateHarvestMortalityEstimatePct` (417-422) compounds the base
`FISH_DAILY_MORTALITY_RATE` over `daysPastMaturity` without the survival floor
or current stress. It can approach 100% while the actual pond has already hit
the 40% survival floor and can lose no more fish. It is advisory only and does
not feed settlement.

## Gate verdict

**Partially functional.** Degradation is genuinely progressive and every
quantity is clamped, with one dead mass-mortality branch and one advisory
estimate that overstates the bounded truth.
