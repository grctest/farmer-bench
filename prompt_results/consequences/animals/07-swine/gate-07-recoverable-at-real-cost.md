# Gate 7 — Recoverable at real cost

**Verdict: pass (source-verified).**

| Damage | Paid action | Cost | Gain / bound | Once-guard | Source |
|---|---|---|---|---|---|
| Overdensity | thin/sell/depopulate | sale fees | welfare and mortality pressure fall with head | sale gate | `housing.ts#checkHousingCapacity`; `livestock-welfare.ts` |
| Feed/water gap | `action:feed\|water`, repair water system | feed lot value; `WATER_REPAIR_CENTS` 25000 | reserve credited a day of need; health recovers `+0.25`/tick when no penalty | same-day health credit once (`careTaskClaimedThisDay`) | `care.ts#creditCareReserves`; `livestock-constants.ts#WATER_*` |
| Ration gap | re-feed complete four-component ration | feed cost | removes missing-line multiplier; switch penalty still settles | `lastRationChange*` | `livestock-ration.ts#evaluateRation` |
| Pen condition | `action:pen_cleaning`, `remediatePenLivestock` | 1200c / 3500c | bedding to 95; ammonia and pest pressure down | one round per phase | `livestock-husbandry.ts#applyPenRemediation` |
| Disease | treat, vaccinate, health programme | task prices | severity/recovery, coverage | treatment records; vaccine interval 30 d | `herd-health-programme.ts#HEALTH_TASKS` |
| Clinical sickness | treat until recovery | vet | flag clears only on documented recovery | persisted flag | `livestock-health.ts#deriveClinicalSick` |
| Cold-wet piglets / creep | warm creep, bedding, feed sow | feed/bedding | bounded head-loss reduction | per tick | `livestock-ration.ts#assessCreepZone`, `#assessColdWetNewborn` |
| Manure | lawful spread, storage, MMP filing | handling + fines | debt moved to fields within setbacks | application records | `manure-storage.ts`; `compliance.ts` |
| Fire/spill | `action:clean_incident` | 450c/point | points removed, residual history kept | history cap 8 | `species-husbandry.ts#herdIncidentCleanupCostCents` |
| Dead stock | disposal render/compost/bury | 1800/400/600c | stops compounding and predation/disease multipliers | paired death/disposal | `predation.ts#chooseDisposalMethod`; `care.ts#pairedDisposalClear` |

No free reset: remediation keeps mortality/disease history; withdrawal survives treatment; a clean pen does not restore lost head. Evidence class: source-verified; no runtime probe.
