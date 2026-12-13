# Stage 2 - Care ledgers

Persona keeps care ledgers current through direct duties and standing rosters. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `husbandry_task` | `src/farmbench/tools/registry/animal-care.ts:344-...` | M/A/E; feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose |
| `manage_workforce` roster/run_round/gaps | `src/farmbench/tools/registry/workforce.ts:33-289` | standing duties |
| Care specs | `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `#daysSinceFed`, `#careStatus`, `#careDutyCoverage`, `#herdIsNeglected` | consumed by welfare and the tick |
| Care record | `#recordCareTask` | stamped by husbandry, vet, herd work and more |
| Welfare input | `livestock-welfare.ts:150-176` (bedding days, care score, neglect issue) | live |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | duty task ids validated | pass | `animal-care.ts` task dispatch | source-verified |
| Reachable | feed needs a real ration lot (WP-01 resolved); water needs a working water system | pass | `544-580` | source-verified |
| Executed | each duty records care and pays its published cost + bound crew wages | pass | `544-651` | source-verified |
| Effective | care staleness lowers the welfare care score and flags neglect | pass | `livestock-welfare.ts:169-182` | source-verified |
| Effective | vaccination duty respects the cold chain and stores efficacy | **partial** - the husbandry route stores default efficacy 1 (see [50/06] and the cross-audit finding in worker-safety WS family) | `animal-care.ts:596-637` | source-verified |
| Effective | standing duties materialize and cover care | pass | `workforce.ts#setStandingDuty`, `#advanceStandingDuties` | source-verified |
| Observable | roster gaps and overdue duties | pass | `manage_workforce action=gaps` | source-verified |
| Settled | one balanced cost per accepted duty | pass | `payCost` | source-verified |
| Durable | care ledger persists on the herd; duplicates for the same tick refused | pass | `recordCareTask`, `care.ts` | source-verified |

## Trace

1. `husbandry_task` validates the herd and animal scope, resolves the care spec, binds crew (wage from the worker, never the caller), checks cash, pays, stamps care and credits any feed/water reserves.
2. `recordCareTask` appends a bounded recent-task record with year/day; the same tick is refused as duplicate.
3. `careStatus` derives `lastBeddingDays`, health penalty per day and `neglected`; `herdWelfare` converts that to the care score and the 'care overdue' issue.
4. `manage_workforce roster` books a standing duty through `setStandingDuty` after an `isCareTask` check; `run_round` completes a manual round; `gaps` reports the roster and overdue duties.
5. `herdIsNeglected` drives herd-health penalties in the tick; the welfare score is a derived read.

## Notes

- A completed care label is not proof of welfare: the welfare score also depends on housing, space, health, bedding, SCC and procedures (stage 1).
- Vaccination through `husbandry_task` stores the default efficacy even when the cold-chain roll was degraded (cross-reference to the worker-safety audit WS-15 family).
