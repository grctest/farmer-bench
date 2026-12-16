# Verification - integrated two-enterprise farmer

## Recorded inputs

Seed `19`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `FORAGE_CROPS`, `applyForageWorkOrderCompletion`, `forageBudgetClosure`, `forageAlerts`, `availableForageKg`, `forageCoverDays` | `src/farmbench/engine/forage.ts:73,1310,1610,1682,1535,1549` |
| `pollinationFactor` / `effectiveHives` | `src/farmbench/engine/bees.ts` |
| `manageBeesPlace` | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` |
| `calculateManureNutrients`, `advanceManureStorageNight`, `applyFinishedCompost` | `src/farmbench/engine/manure-application.ts`, `src/farmbench/engine/manure-storage.ts` |
| `harvestApiaryHoney`, `honeyGrade`, `sellLivestockProduct` | `src/farmbench/tools/livestock/registry-apiary-harvest.ts`; `src/farmbench/engine/apiary-quality.ts`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:461` |
| `capacityResourcesForState`, `autoResumeDecision` | `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/carry-over.ts` |
| `activeDomains`, `assertDomainCapabilities` | `src/farmbench/engine/active-domains.ts` |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts` |

## What the source establishes

- Two domains coexist in one fixed system set, share one capacity pool, and exchange real persisted state (feed, pollination, manure nutrients).
- Forage budget/alert math is not bound to the herd's actual ration or consumption.

## What the source cannot establish

- Profitability of the two-enterprise loop over one year on a fixed seed.
- Runtime success of the full dispatcher loop.
