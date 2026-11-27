# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that every enterprise's orders make progress, or is arbitration cosmetic?

## Intended contract (docs)

`lat.md/runner-scripts.md#Scripted farm driver`: the fixed-seed 365-day reference result is published in `docs/reference/scripted-year-baseline.json`; `README.md` calls it evidence, not a profitability claim. `lat.md/finance#Ledger`: every money movement is a balanced posting; `lat.md/simulation#Tick ordering` runs invariant checks each tick.

## What works

- The fixed-seed clock and state identity are deterministic and observable. `bun run farmbench run --seed 1` → `{steps:1460, navCents:20052656, finalHash:"5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa"}`. Smoke `bun run farmbench smoke --seed 1` advanced 4 phases. A 30-day dispatcher probe ended at hash `b13c11c167a4c97748788b72d1cd11568a84a5c74818405388040e0988dbe311`.
- Real settlement is observable for dispatched orders. Probe `probe-live.ts` `settlement`: ledger postings 4→59, notices 0→108, `WORK_ORDER_COMPLETE` notice "WO-001 complete", and the day-by-day timeline shows progress 0%→79%→86%→100%. The completed order posted fuel/wear costs through `postWorkOrderCosts` (`index.ts#createSchedulerSystem:1148-1167`).
- Observation exposes per-order progress, status, priority, and enterprise (`observe.ts:858-880`), and `get_action_capacity` exposes queue depth (registry/scheduler.ts:225-229), so an agent can reconcile completions against the work-order view and the ledger.

## What is broken or missing for an AI agent

- **The published 365-day reference path aborts on seed 1.** `bun run farmbench run --seed 1 --driver scripted_farm_year` exited 1 twice with `Canonical JSON does not allow values of type undefined` (the reference audit recorded a different abort on this driver, `RESIDUE_REJECTED`; either way the fixed-seed evidence path is broken in the current tree). No fresh 365-day work-order arbitration evidence can be regenerated from the shipped script.
- **No per-enterprise progress evidence exists.** `scoreFarmRun`/`buildFinancialReport` report farm-level NAV and ledger totals; there is no per-`enterpriseId` completion count or progress rollup, and enterprise ids are not settable (stage 1). An agent cannot answer "did the low-priority enterprise's orders make progress?" from any published report — only from raw `state.workOrders` in a probe.
- **The 1460-tick no-op year advances zero work orders** (`steps:1460` with no queued orders in the opening state), so its 1460-tick hash is evidence of clock plumbing, not of arbitration.
- **No settlement evidence can be produced for the persona's intended scenario**, because the two-enterprise queue cannot be staged from a fresh seed-1 opening (stage 6: `buy_land` `INSUFFICIENT_FUNDS`, second activation `OPERATOR_BUSY`). The only settlement observed was a single priority-9 order on the single starting field.

## Fix

1. Fix the scripted seed-1 abort (locate the `undefined` field in the scripted settlement/dry-down path), then regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` and verify with `bun run reference:check`.
2. Add a per-enterprise arbitration report to `Observation`/`get_action_capacity`: `{enterpriseId, queued, active, complete, avgProgressPct}` derived from `state.workOrders`, so progress is observable without a probe.
3. Add a seeded regression driver that files a whole-farm plan, queues high- and low-priority orders for two enterprises, runs 365 days, and publishes a per-enterprise completion count as part of the reference evidence.
4. Make multi-enterprise staging reachable at opening (stage 6 fix) so the evidence can be generated through the public tool surface rather than synthetic state.

## Evidence citations

`docs/reference/scripted-year-baseline.json` (per `lat.md/runner-scripts.md#Scripted farm driver:7-11`); `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1148-1167`; `src/farmbench/engine/observe.ts#buildObservation:858-880`; `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:225-229`; probes `probe-live.ts` fields `settlement`, `timeline`, `liveSetup`, CLI runs for no-op/scripted `--seed 1`.
