# 3 Colony management — feed/water/treat/requeen/split, upkeep

Evidence: source-verified.

| Action | Exact source | Gates / units / recovery |
|---|---|---|
| Routing + chore cap | `manageBees:355` wraps core; `withApiaryChoreCount:63` | direct-charge actions (place/feed/water/treat/requeen/split/reposition/harvest/clean_storage `:45-56`); per-phase cap `APIARY_CHORE_PHASE_CAP=8`: chore 9+ posts once-keyed overtime + notice, published `choreCapacityBound` (`:90-165`) — cap is priced, not blocking (HNY-04 disclosure) |
| Worker availability | `beeChoreBlocked:65` → `beeChoreWorkerAvailable` (`labor-system.ts`) | `WORKER_UNAVAILABLE` w/ enablingTool `hire_worker` — **solo honey farmer with no hands must rely on owner availability in that helper; if owner unavailable, bee chores block with a hire hint the persona cannot use** (recovery = rest_until_fit / next day). Flagged in findings as Low-Medium friction, HNY-V6-07 |
| `feed` | `manageBeesFeed` (`:291` worker gate); syrup lot kg | lot quantity integer kg, value pro-rated (`:339-369` pattern); syrup reserve seam |
| `water` | `manageBeesWater:431` | `colonyWaterHaulCostCents:150` (`bees.ts`, `WATER_HAUL_CENTS_PER_L`), drought/dearth severity constants; waterL seam |
| `treat` (Varroa) | `manageBeesTreat:547` | inactive colony / active treatment-or-withdrawal rejected (`:564-580`); honey supers + !force → `LABEL_VIOLATION` w/ withdrawalDays (`:581-595`); catalog mite-treatment lot required (`:596-633`, dose integer ≥1); cost `min(lotCostPerDose, calibratedVarroaTreatmentCentsPerHive)` (`:634-646`), efficacy/withdrawal from catalog rules, caller `efficacy/withdrawalDays` ignored (`:636-638`); forced treatment condemns honey (kg→0, residue flag, shrinkage posting, standing hit `:683+`); withdrawalTicks = (treatment+post)×4 (`:661-664`) |
| `requeen`/`split` | `manageBeesRequeue:832`, `manageBeesSplit:967` | `splitGate` single authority (queenright, ≥10k pop, health≥50, no withdrawal, ≥5kg syrup, season room — lat `livestock#Shared apiary gates`); ids via high-water |
| `reposition` / `stand_upkeep` | `manageBeesReposition:1210`; upkeep router `manageApiaryUpkeep` (`registry-apiary-upkeep.ts`, routed first `bees.ts:202`) | move stress `hiveMoveStress` when unbriefed; stand-plan required for contracted colonies (stage 2) |
| Winter loss | `settleApiaryWinterAndStorage` (`bees-winter-storage.ts`, lat `livestock#Winter ration…`) inside `updateColony` tick | feed-deficit health/population debit at autumn/spring assessments; starvation after grace ticks |

Verdict: **Pass with HNY-V6-03** (extraction, stage 5, is routed through same tool but is a colony-honey debit, not care) and HNY-V6-07. Rejection codes are specific (`UNKNOWN_ID`, `LABEL_VIOLATION`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`) and handlers return unchanged state on traced rejections.
