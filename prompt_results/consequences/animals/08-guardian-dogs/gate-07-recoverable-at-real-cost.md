# Gate 7 — Recoverable at real cost

**Verdict: pass for care/walk/yard/assign; one permanent trap (source-verified).**

| Damage | Paid action | Cost | Gain / bound | Once-guard | Source |
|---|---|---|---|---|---|
| Missed care | `action:feed\|water`, vet | feed lot, vet fee | reserve day, health recovery `+0.25`/tick when no penalty | same-day health credit once | `care.ts#creditCareReserves`, `#careTaskClaimedThisDay` |
| Missed walk | `walk_guardian_dogs` | 800c / 7d | restores freshness and `+1` health | chore phase guard | `species-husbandry.ts#performSpeciesChore` |
| Bad yard | `repair_yard` / `water_yard` | 12000c / 400c | secured+sheltered / water topped and stamped | yard rewrite once per call | `species-husbandry.ts` |
| Stale water | `water_yard` (+ reserve) | 400c | water flag true and care stamp fresh for 2 days | per phase | `species-husbandry.ts#guardianWalkReduction` |
| Sick dog | vet treat, health programme | vet fee | health rises above the 70 assignment floor | treatment records | `livestock-health.ts#recordTreatment` |
| Lost protection | reassign after walk/yard fix | none | `assignedGuardianReduction` restored | dedupe of ids | `predation.ts#assignGuardian` |
| Predation pressure | install controls, hygiene, dispose | 35000/18000/8000/10000c, 1200c, 1800c | multiplicative risk reduction | control cap 8 | `predation.ts#installPredatorControl` |
| Dead dog | dispose and buy replacement | 1800/400/600c + 40000c | no free capacity; protection only after walk+assign | n/a | `predation.ts#chooseDisposalMethod`; `buy_livestock` |

## Permanent trap

A range-housed dog bought without a structure gets `secured:false`. `repair_yard` refuses (`needs confined housing or an assigned structure`), `water_yard` preserves the false flag, and `guardianWalkReduction` returns 0, so no assignment is possible. The only recovery is buying housing or moving the dog into an existing structure, neither of which the yard chores perform. GD-01.

No free reset: a repaired yard/walk restores deterrence but not lost predation history or posted liability. Evidence class: source-verified; no runtime probe.
