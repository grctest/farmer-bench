# Stage 5 - Fatigue, recovery and overtime

Question: does `fatigueGainForHours` charge fatigue per cut, `NIGHT_FATIGUE_RECOVERY_POINTS` recover it, overtime use the published multiplier, and does a fatigued cutter's quality or safety actually change through `safetyIncidentRate`?

## Verdict

Partially functional. Fatigue accrues and recovers durably, and overtime uses the published 1.5 multiplier. But the cut itself never rolls a safety incident, so fatigue only bites later through the Night pass and the availability cutoff - not at the moment of cutting.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Fatigue per hours | `labor.ts#fatigueGainForHours` (163-170): `5*(hours-8)` capped 100, zero below 8 h | source-verified | Pass |
| Fatigue applied on cut | `postFlowerCutLabour` -> `updateWorkerDay` (line 285-289) | source-verified | Pass |
| Overtime multiplier | `OWNER_OPERATOR_BANDS.overtimeMultiplier` = 1.5 from catalog | source-verified | Pass |
| Night recovery | `labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` = 12, applied to employed hands in the Night labour pass | source-verified | Pass |
| Fatigue gates availability | `workerAvailable` requires `fatigue < 90` (`labor.ts:466-475`) | source-verified | Pass |
| Cut rolls safety incident | `postFlowerCutLabour` calls only `updateWorkerDay` + `recordOperatorHoursWorked`; `safetyIncidentRate`/`heatInjuryFactor` run only in `labor-system.ts` Night pass (254, 797-810) | source-verified | **Fail - FCC-04** |
| Durable across four bloom windows | Fatigue and pay are on the worker record; the day seam is absolute-day keyed and Night-cleared | source-verified | Pass |
| Heat consequence at the cut | none synchronous | source-verified | **Fail - FCC-04** |

## Trace

A cut adds `5*(hours-8)` fatigue for a shift over eight hours (zero for a short cut), uses the 1.5 overtime multiplier when computing pay, and accumulates hours against the absolute day. The Night labour pass recovers 12 points per employed hand and separately applies `safetyIncidentRate` from fatigue, PPE and heat; a hand at 90 fatigue becomes unavailable for the next binding. So fatigue is durable and consequential across cuts, but the synchronous cut posting has no injury roll: a cut in dangerous heat with no gloves is consequence-free until Night, and the injury cannot interrupt the cut that caused it.

## Findings

- **FCC-04 (Medium)** - no heat/injury consequence on the synchronous cut posting.

See [findings-and-fixes.md](./findings-and-fixes.md).
