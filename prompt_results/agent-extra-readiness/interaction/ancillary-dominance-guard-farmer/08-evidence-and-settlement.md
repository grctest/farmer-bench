# 08 — Evidence and settlement

Stage: does a fixed-seed 365-day year produce observable evidence that the guard holds and capped calls settle real cash, or is the mechanic cosmetic?

## What the fixed-seed probes show

All probes ran on seed `1` through `createRun` → `createSession` → `invokeTool` (no live provider):

| Probe | Observed |
|---|---|
| Morning cap | 8 h × 2000 = 16,000 gross → `OK`, `recordedCents: 6000`, cash `10,000,000 → 10,006,000`, balanced `cash/custom_work` posting |
| Repeated capped calls | 4 identical calls → `OK` each; cash stays 10,006,000; 0 strikes, 0 locks |
| Afternoon cap | `OK`, `recordedCents: 9000` |
| Evening cap | `OK`, `recordedCents: 4500` |
| Season boundary (`incomeCents: 3,999,000`) | `OK`, `recordedCents: 1000`, season reaches 4,000,000; later calls `OK`, `recordedCents: 0`, `dominanceBlocked: true` |
| Posted custom-work offer + completed harvest order | `OK`, `grossCents: 8000`, `recordedCents: 6000`, cash +6000 |
| Neighbour offer via `accept_custom_job` (mature corn) | `OK`, `revenueCents: 6000` of `grossCents: 8000`, ancillary seam `incomeCents: 6000` |
| `runSalesMechanicScenario('custom_hire', '1')` | `record_ancillary_income: OK`, `targetValueFlowCents: 6000`, `ledgerBalanced: true` |

## Committed reference artifacts

- `docs/reference/scripted-year-baseline.json` — seed-1 `scripted_farm_year` (365 days): opening NAV `35,110,638`, terminal NAV `12,064,668`, profit `-23,045,970`, outcome `completed`.
- Same file — `mechanicScenarios[custom_hire]`, seed `1`: `toolCodes: [{record_ancillary_income: OK}]`, `targetValueFlowCents: 6000`, `ledgerBalanced: true`. A 10,000-cent morning wage is capped to 6,000 and that capped amount reaches cash.
- Same file — `lensCounterfactuals[57-custom-hire-farmer]`, seed `3`: careful arm (10,000/h) vs control arm (1,000/h) on `cash`, `deltaCents: 5000`, `pass: true`. The 10,000 gross is truncated to 6,000 by the morning cap, so the recorded delta proves the cap is live and settles real cash.

## What is missing (year scale)

The committed 365-day scripted year does **not** exercise either cap: `src/farmbench/runner/scripted-day-loop.ts` calls `record_ancillary_income` once per day in the afternoon with `offFarmHours: 1` and `wageCentsPerHour: 8_500`. That is below the afternoon cap (9,000) every day and totals `3,102,500` cents over 365 days, below the 4,000,000-cent season ceiling. So the year-scale artifact verifies that ancillary income runs without breaking the year, but it does **not** verify the dominance boundary or the season ceiling.

The only committed cap-exercising evidence is the one-step `custom_hire` mechanic scenario and the seed-3 `57-custom-hire-farmer` lens (10,000 → 6,000). The season boundary and multi-day phase accumulation are exercised only by our seed-1 probes and the unit suite (`tests/unit/engine/p1-ancillary-income.test.ts`, `tests/unit/engine/waste-ancillary-income.test.ts`).

## Fix

- Add a scripted/lens scenario that posts a daily wage above the phase cap (for example 20,000/hour) and asserts (a) the ledger cash reaches the phase cap per day, (b) the season ceiling stops income once the cumulative reaches 4,000,000, and (c) the run completes with `ledgerBalanced: true` and no `LIMIT_REACHED`.
- Alternatively, extend the `custom_hire` mechanic scenario to loop phases/days until the season ceiling is reached, and add its expected hash to `docs/reference/scripted-year-baseline.json`.

## Evidence

- `runtime-probed`: the probe table above (all seed 1; probes ran in `/tmp` and did not mutate the repository).
- `artifact`: `docs/reference/scripted-year-baseline.json` attempts, mechanicScenarios, lensCounterfactuals.
- `source-verified`: `scripted-day-loop.ts` daily ancillary call (8,500 cents, afternoon); `custom-job-market.ts#acceptCustomJob` cap math; `registry/finance.ts` `record_ancillary_income` cap math.
