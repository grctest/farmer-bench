# Stage 3 — Pivot via real tools

Use `buy_livestock`, `manage_bees` establish, `buy_machine` and `buy_land`; confirm each tool is routed and mutates state.

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | four concrete tools |
| Registration/availability | `livestock.ts:100`, `apiary.ts:46`, `machinery.ts:820`, `leases.ts:738` |
| Handler | each tool's `invoke` |
| Engine mutation | herds, apiary colonies, machines, land parcels |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.livestock`, `state.apiary`, `state.machinery`, `state.land` |
| Observation/alert | domains (stage 4) |
| Ledger/NAV | cash / asset accounts |
| Source symbol | `src/farmbench/tools/livestock/livestock.ts:100`; `src/farmbench/tools/registry/leases.ts:738` |
| Evidence class | source-verified |

## Trace

`buy_livestock` has no prerequisite and calls `buyLivestock` (`livestock.ts:97-107`). `manage_bees` routes to `invokeApiaryTool` which supports `establish` (`apiary.ts:42-53`). `buy_machine` is registered at `machinery.ts:820`. `buy_land` resolves the catalog parcel and mutates tenure (`leases.ts:738-807+`). Each is a real registry entry with a handler, not a notice-only stub. (Whether the *domain set* reflects them is stage 4.)
