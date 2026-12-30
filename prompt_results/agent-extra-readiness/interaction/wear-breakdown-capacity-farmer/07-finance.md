# 07 — Finance

## Scope

Do wear, breakdown, lay-up and repair post real ledger cost rather than a
notice-only record?

## Contract (docs)

- `lat.md/finance.md#Ledger`: costs post as double-entry ledger entries.
- `lat.md/machinery-labor.md#Machinery wear`: `repair_machine` posts
  `partsCents + labourCents` as the repairs debit; a fire cleanup posts once;
  "Condition loss posts outOfService with readyTick, and losses with cash post
  once per fire".
- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`: the shop
  `pay()` posts `repairs`/`cash`.

## Runtime ledger evidence (seed 1)

| Event | Probe | `repairs` debit | Cash moved | Memo |
|---|---|---|---|---|
| Work tick wear | probe-02 | **500c** | −500c | `WO-001 costs` |
| Breakdown (tick 0) | probe-02 | 0c | 0c | *(none)* |
| Breakdown auto-repair completion | probe-02 | 0c | 0c | `REPAIR_COMPLETED` notice only |
| Grounding | probe-02 | 0c | 0c | *(no notice, no post)* |
| Manual `repair_machine` | probe-04 | **54,409c** | −54,409c | `Equipment repair … (dealer)` |
| Day-1 winter lay-up (10 units) | probe-03 | **85,000c** | −85,000c | `Winter lay-up <id>` ×10 |
| Upkeep reserve (unrelated) | probe-03 | 1,593c | −1,593c | `Upkeep reserve` |

## What works

- Wear has a real per-tick repair debit (`wearCents` in
  `scheduler/index.ts` ~L2160-2226).
- Manual repair charges the exact quote to `repairs` and credits `cash`.
- Lay-up posts 8,500c per machine to `repairs`/`cash` and emits
  `MACHINE_LAID_UP`.
- Fires, spills, maintenance and shop jobs all have `repairs`/`cash` postings
  (source-verified: `machinery-system.ts` L2650, `settleMachineSpills`,
  `runScheduledMaintenance` L2918, `shop.ts#pay`).

## Gaps

1. **Breakdown repair is free** (F2). The breakdown block computes a
   `machineRepairQuote` for the downtime only and `completeReadyRepairs` clears
   `outOfService` with no ledger entry. An agent can run the whole year and never
   pay for a single breakdown repair — the largest structural finance hole in
   this lens.
2. **No breakdown notice** (F2): the agent has to poll `get_machinery_status`
   to discover the failure; only `REPAIR_COMPLETED` appears.
3. **Repair spend is not surfaced by the machinery tools** (F6):
   `machineryConditionRepairProjection` (which computes `repairCashCents`) has
   no caller outside `lifecycle-drivers-environmental.ts`. `get_machinery_status`
   and `buildObservation` never show cumulative repair spend; the agent must use
   `get_finance`.
4. The 500c work-tick wear debit is small relative to a 54k repair; wear cash and
   condition wear are separate ledgers (wear is cash-costed, condition is free
   except through repair). Not a bug — worth stating so an agent does not expect
   condition loss to be a liability.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: wear/repair/lay-up post real ledger cost; breakdown does not
