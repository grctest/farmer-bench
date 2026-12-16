# Verification - forage/hay enterprise farmer

## Recorded inputs

Seed `23`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `FORAGE_CROPS`, `isForageCropId`, `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `FORAGE_TEST_TURNAROUND_DAYS` | `src/farmbench/engine/forage.ts:73,102,140,141,198` |
| `applyForageWorkOrderCompletion`, `advanceForageNight`, `projectForageWindrows` | `src/farmbench/engine/forage.ts:1310,773,637` |
| `setForageBudget`, `forageCoverDays`, `forageBudgetClosure`, `testForageLot`, `forageAlerts` | `src/farmbench/engine/forage.ts:1472,1549,1610,1416,1682` |
| `manage_forage` single entry and action branches | `src/farmbench/tools/registry-work-order-forage.ts:39,53,226,237,262` |
| `sell_forage` | `src/farmbench/tools/registry/markets.ts:690` |
| `assertForageState` | `src/farmbench/engine/state/invariants-extra.ts` |

## What the source establishes

- One registered `manage_forage` tool covers schedule/test/budget/status, and mow/rake/bale completion lands in windrow and lot state.
- Ordinary spoilage at Night does not post its loss to the ledger.

## What the source cannot establish

- Profitability of a hay year on a fixed seed, or the effect of rain damage on a realised margin.
- Runtime dispatcher success (no probe run).
