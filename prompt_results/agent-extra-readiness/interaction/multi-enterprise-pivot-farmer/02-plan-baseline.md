# Stage 2 — Plan baseline

**Status: WORKS.** The first whole-farm plan persists as a real queryable baseline.
*Evidence: runtime-probed + source-verified.*

`src/farmbench/engine/farm-plan.ts#recordFarmPlan` (94-149) validates the input, refuses a
second same-year plan without `amend:true` (112-118), and files a `FarmPlan` with a stable
id `FARMPLAN-<year>-<n>` (130). `latestFarmPlan` (204-220) resolves the current baseline.
Live chain: `tools/registry/farm-plan.ts` → `recordFarmPlan` → `extendedSystems.farmPlan`.
Seed-1 probe with a valid plan input: `recordFarmPlan` returned `ok:true`; two same-year
filings (second with `amend:true`) produced `FARMPLAN-0-1` then `FARMPLAN-0-2`, and
`latestFarmPlan` returned the second. *runtime-probed.*

`Observation.farmPlan` now publishes the baseline (`observe.ts:1745,2385,2542`), so the
agent can query it from one view — the previously reported "plan not in observation"
finding is **now fixed**.
