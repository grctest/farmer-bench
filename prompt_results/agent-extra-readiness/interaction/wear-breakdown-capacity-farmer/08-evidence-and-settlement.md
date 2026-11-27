# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed year show slots falling with machine condition and cost being charged, or is the fleet cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` says one canonical order runs every phase tick and checks invariants; `#Determinism` says seed-addressed draws make replays bit-identical. `lat.md/agent-readiness.md` (lines 81, 95) treats a fixed-seed dispatcher year as the acceptance evidence for reachability and settlement. `README.md` (line 3) cautions that the shipped driver is not yet proven profitable — profitability is out of scope here.

## What works

- The fleet is **not cosmetic**. probe4 ran 365 seed-1 machinery ticks with two re-armed active 8-hour till orders and sampled every 30 days: `utility_tractor_75` condition fell 65→64.6 (day 1) →52.2 (30) →37.8 (60, grounded, `oosA: true`) →24.2 (90) →0 (by day 180); fleet slots fell 10 (day 1/30) → 8 (day 60 onward) and stayed 8 through day 360, with 242 breakdown-days. This is a deterministic, observable relationship between condition and capacity.
- On the full dispatcher path, real work charges cost: probe1's 12 `end_phase`s raised the `repairs` ledger from 0 to 4,862 cents and postings from 1 to 18, and `get_observation.activity.postings` carried them. Repair charged 432,000 cents (probe2) and lay-up charged 85,000 cents in realism (probe3). All balances stayed reconciled (`cash == ledger cash` in probe1).
- Breakdown is deterministic under the seed: `rollBreakdown('1', day, …, 0.1156)` returned true on day 1 in probe2 and the machinery system grounded the machine the same tick; the paused order surfaced a recovery alert naming `repair_machine` and `activate_work_order`.

## What is broken or missing for an AI agent

- **Cost and capacity are not coupled at the breakdown event.** The year trace shows capacity falling on wear/breakdown, but probe4's machinery-only path posted 0 repair cents and probe3 showed a breakdown with 0 cost / 0 notice. A full dispatcher year does post wear cost (probe1), but nothing posts *because a machine broke*; the agent cannot attribute a capacity drop to a ledger entry.
- **The year-long evidence shows a fleet that grinds to a permanent halt.** Both worked machines reached condition 0 and slots stabilized at 8 of 10; the auto `REPAIR_COMPLETED` cycles never restored condition (stage 4), so without deliberate `repair_machine`/`manage_shop` actions the serviceable fleet only shrinks. probe2b confirms a repair is required to bring a grounded machine back.
- The capacity floor of 1 (stage 1) means this trace would never show 0 slots even if every machine died — the agent cannot use `get_action_capacity.machines == 0` as a bankrupt-fleet signal.

## Fix

1. Couple capacity loss to a posted, noticed breakdown event (F1) so a fixed-seed year yields a trace where slot drops line up with `activity.postings` memos and notice codes.
2. Fix the false auto-recovery (F2) so an unattended breakdown either genuinely returns the slot or stays visibly grounded, making the required repair action unambiguous.
3. Expose the true serviceable count (F3) so a year where the fleet dies reports 0 slots rather than a misleading 1.

## Evidence citations

`src/farmbench/engine/machinery-system.ts#createMachinerySystem:118`, `#completeReadyRepairs:422`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:931`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55`, `src/farmbench/engine/observe.ts#buildObservation:667`; `--seed 1` `probe4.ts` (`year.samples`, `breakdownDayCount`), `probe1.ts` (`snapshots`), `probe2.ts`, `probe3.ts`, `probe2b.ts`.
