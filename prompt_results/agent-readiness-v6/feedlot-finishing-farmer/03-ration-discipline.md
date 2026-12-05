# 103 Stage 3 — Ration discipline

Question: do `evaluateRation` and `rationSwitchPenalty` enforce component completeness and switch loss across the documented transition days?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | Feed action on `manage_livestock` (order 81; description lists feed components/transitionDays, `livestock.ts:91`); handler in `registry-livestock.ts` uses `evaluateRation` (:609) | Pass |
| Reachable | Livestock domain required; feedlot ration card: required cattle-grain/hay/silage lines (`livestock-ration.ts:75` SPECIES_RATIONS['feedlot'], catalog feed list `animals.json:64`) | Pass |
| Executed | Feed handler persists `feedLot.components` + `lastRationChange{YearIndex,Day}` stamps from the clock; Night `herdDiscipline` (`livestock-husbandry.ts:291-381`) reads them every tick | Pass |
| Effective | Completeness: `evaluateRation` (`livestock-ration.ts:210-309`) → `outputMultiplier` (complete 1 / substituteOnly 0.7 / else 0.45; forbidden component 0.5 + `FORBIDDEN_COMPONENT`) multiplied into `gainMultiplier` (`husbandry.ts:302-303`) and yield multiplier (:319). Switch: `rationSwitchPenalty` (`ration.ts:460-472`, `RATION_TRANSITION_DAYS=7` :454) → +0.6 healthPenalty/day and acidosis notice while `elapsed<7` (`husbandry.ts:373-380`) | Pass |
| Observable | Notices name missing components (`husbandry.ts:320-324`); ration result is published by feed handler | Pass |
| Settled/durable | Penalties fold into persisted health/weight via tick; no cash mint | Pass |
| Repeatable | Switch stamps reset on each ration change, so a second transition re-enters the 7-day window | Pass (runtime not probed) |

Caller-phase note: cattle phase is re-derived nightly from age (`cattlePhaseForAgeDays`, `husbandry.ts:347-364`) — a caller `phase` label cannot dodge the penalty, per the comment at :344-346.

**Stage verdict: Fully functional (source-verified). Runtime not re-probed.**
