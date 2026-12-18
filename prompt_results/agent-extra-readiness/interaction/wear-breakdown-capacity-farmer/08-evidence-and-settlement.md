# Stage 8 — Evidence and settlement

**Question.** Does a fixed-seed year show slots falling with condition and cost
charged, or is the fleet cosmetic? Provide evidence.

**Evidence policy for this re-run.** Per operator instruction, **no tests were run and
the fixed-seed dispatcher probe was skipped**; runtime behavior was **not
re-probed**. Every conclusion below is static source evidence: a file/symbol pair
plus its live-caller chain. The one committed probe artifact found is cited only as
a historical lead, never as fresh evidence. No live model/LLM provider was invoked.

## Static evidence that the fleet is not cosmetic

| Guarantee | File/symbol | Live caller chain | Observable effect |
|---|---|---|---|
| Condition decays on real work | `machinery.ts#applyMachineWear` (265) | `systems.ts#createStandardSystems` → `tick.ts#runTick` → `facade.ts#endPhase` → `machinery-system.ts#createMachinerySystem#run` (497, 518) | lower `condition`, recomputed `resaleValueCents` (NAV) |
| Wear rescales NAV | `machinery.ts#withRecomputedResale` (561) | `applyMachineWear` → `withRecomputedResale` | `resaleValueCents` follows condition from stable `fullConditionValueCents` |
| Grounded/broken unit loses slot | `capacity.ts#groundedMachineCountForState` (147), `#capacityResourcesForState` (372–398) | `registry/scheduler.ts#get_action_capacity`, `scheduler/index.ts#runScheduler`, `capacity.ts#capacityTruthView` → `capacityResourcesForState` | `machines = serviceable.length - grounded`; `outOfService`/laid-up/undelivered excluded |
| Breakdown is drawn, not decorative | `machinery.ts#rollBreakdown` (446) | `machinery-system.ts#createMachinerySystem#run` (476) and `registry/livestock.ts` (1844) | `outOfService`, `readyTick`, paused orders, `workshopJobId` |
| Paused orders resume on repair | `machinery-system.ts#completeReadyRepairs` (1049); `machinery.ts#pausedWorkOrderIdsForMachine` (1178) | `createMachinerySystem#run` (269); `registry/machinery-repair.ts#repair_machine` (303) | orders flip back to `active` at ready tick; `REPAIR_COMPLETED` notice |
| Quote charges the ledger | `machinery.ts#machineRepairQuote` (1129), `#repairQuoteCents` (1042) | `registry/machinery-repair.ts#repair_machine` → `postOnceKeyedLedgerEntry` (415); `shop.ts#openRepairJob` → `pay` | `repairs` debit, `cash`/`inventory` credits, once-keyed |
| Lay-up notice + cost in standard | `machinery-system.ts#MACHINE_LAY_UP_NOTICE` (2359), `MACHINE_LAY_UP_COST_CENTS` (2356) | `machinery-logistics.ts#layUpToolEntry` (1699) and `machinery-system.ts#applyMachineLayUp` (2442–2550) | `repairs`/`cash` 8,500¢ posting + `MACHINE_LAID_UP` notice |

**Conclusion:** slots and cost demonstrably move with condition/grounding in source,
so the fleet is not cosmetic. The one place where a state change has no settlement is
the breakdown event itself (F1), and the one place where capacity change is
unexplained to the agent is the readout (F2).

## Committed probe artifacts (historical lead only)

- `src/farmbench/validity/runtime-reprobe.ts#RUNTIME_REPROBE_SEAMS` includes a
  `machinery` seam that calls `get_machinery_status` with `RUNTIME_REPROBE_SEED = '3'`
  (line 66) and asserts only `envelope.code === 'OK'` plus hash before/after. It does
  **not** drive a worked season, force a low condition, or assert that
  `get_action_capacity.machines` falls. This is the gap identified as prior F6 / new
  F5.
- The maintenance-shop probes referenced by the persona exist in the test tree but
  were not run (operator forbids tests) and, in any case, cover repair settlement,
  not the capacity consequence.

## What is broken or missing for the agent

- **F5 (Low) — no committed forced-low-condition wear→capacity evidence.** There is
  no artifact that takes a `--seed 1` run, applies real work/wear until a machine
  grounds, and records both the drop in `get_action_capacity.machines` and the
  ledger posting. An auditor or future agent cannot point to a reproducible
  low-condition case; all evidence here is static.
- F1/F2/F3/F4/F6 (see stages 1–7 and `findings-and-fixes.md`) remain the open
  functional/disclosure gaps.

## How to fix

- Add a deterministic probe (static spec + committed artifact) that, under seed `1`,
  drives a machine below `GROUNDED_CONDITION` through the normal tick path, then
  calls `get_action_capacity` and `get_machinery_status` and asserts: machine slot
  removed, `grounded: true` with an enabling tool, paused order reason
  `machine breakdown`, a once-keyed ledger loss/repair posting, and re-binding after
  repair. Keep it opt-in and operator-authorized (per the probe policy in
  `lat.md/finance.md#Idempotent settlement and observation parity`); do not run it
  in this audit.

**Verdict for this stage:** source-verified end-to-end loop; no runtime probe re-run;
the fleet is not cosmetic, but F1/F2 remain and no forced-low-condition artifact
exists (F5).
