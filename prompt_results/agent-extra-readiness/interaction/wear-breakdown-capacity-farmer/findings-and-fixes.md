# Findings and fixes - wear, breakdown, capacity

Ranked Critical / High / Medium / Low. Every finding is source-verified by
`file:symbol` with its live-caller chain. No dispatcher probe was run in this
batch (runtime not re-probed); the fixed-seed probe design is in
`08-evidence-and-settlement.md`. Fixed setup for any future probe: `--seed 1`,
standard realism ruleset, 365 days.

Counts: 0 Critical, 0 High, 2 Medium, 2 Low.

---

## WB-03 - Winter lay-up can charge 8,500 cents repeatedly for the same machine

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/machinery-system.ts:2476-2588` (Night
  lay-up; posting `2529-2546`, no once key); `layUpProtectionActive`
  `2423-2440`; free draw-out tool
  `src/farmbench/tools/registry/machinery-logistics.ts:1943+`; caller of the
  Night pass `machinery-system.ts:676-680`.
- **Why:** every freezing Night lays up every idle, unprotected machine and posts 8,500 cents. The draw-out tool clears `laidUp`, which clears the protection, so an agent that needs the machine in winter is charged again the next Night - unbounded within the season. The tool's own description says the tool posts "the single annual charge", but nothing enforces annually.
- **Exact fix:** post lay-up through `postOnceKeyedLedgerEntry` with
  `lay-up:${machineId}:${clock.yearIndex}` and make the Night pass skip a
  machine whose once key exists for the year.
- **Positive regression:** lay up, draw out, run another freezing Night - no second charge, and the notice is keyed by `(machine, year)`.
- **Negative regression:** a machine never laid up this year is still charged once and laid up exactly as today.

---

## WB-04 - Spare parts are a starting-only, non-renewable resource; dealer repair credits inventory without consuming it

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** opening lot `src/farmbench/engine/scenario.ts:219-225`; no
  catalog entry (`grep spare-parts` over `catalog/` is empty); yard requirement
  and consumption `src/farmbench/tools/registry/machinery-repair.ts:244-280`;
  dealer parts check `288-296`; parts inventory credit `423-432`; live tool
  `repair_machine` (`machinery-repair.ts:55`).
- **Why:** the only spare-parts lot is the one seeded at opening; nothing can
  produce or sell more. One yard repair consumes it, after which yard repair is
  permanently refused with `PARTS_UNAVAILABLE` and every dealer repair pays the
  2-5 day parts delay. A dealer repair meanwhile treats any stocked lot as
  "parts in stock" without consuming it, yet credits the inventory account for
  the parts value each time, so ledger inventory and lot rows diverge.
- **Exact fix:** add a `spare-parts` product to the input catalog (so
  `order_input` can restock), or mint parts from the shop; and on the dealer
  path either consume one unit like the yard path or stop crediting
  `inventory` for parts.
- **Positive regression:** after a dealer repair with a stocked lot, the lot quantity falls by one and the inventory account falls by the same value (or no inventory credit is posted).
- **Negative regression:** yard repair with a stocked lot behaves exactly as today; a repair with no parts still succeeds with the modeled delay.

---

## WB-01 - Empty fleet still reports one machine slot

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scheduler/capacity.ts:410-413` with
  `DEFAULT_CAPACITY_RESOURCES` `86-90`; caller
  `src/farmbench/tools/registry/scheduler.ts:198-277` (`get_action_capacity`);
  comments claiming no phantom floor `capacity.ts:144-151`, `405-416`;
  `sell_machine` `tools/registry/machinery.ts:1477`.
- **Why:** when `state.machinery.machines.length === 0` the function returns `base.machines` (1) instead of 0, so the capacity tool reports a schedulable machine that does not exist. Dispatch still refuses (no capable machine), so this is a lying readout, not free work.
- **Exact fix:** `machines: state.machinery.machines.length === 0 ? 0 : serviceable.length - grounded`, keeping `base` only for a caller that has no state (there is none today).
- **Positive regression:** with every machine sold, `get_action_capacity` reports `machines: 0, schedulableMachines: 0`.
- **Negative regression:** with any machine present the count is unchanged.

---

## WB-02 - The manual lay-up branch is dead code

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/machinery-system.ts:2476-2497`
  (`const automatic = true;`, the `else` branch and the `!automatic` filter);
  `layUpRequested` writers `machinery-system.ts:2554`,
  `machinery-logistics.ts:1713` (both write `false`); declaration
  `engine/machinery.ts:76`.
- **Why:** `automatic` is hardcoded true, and no code writes `layUpRequested: true`, so the `NOT_REQUESTED` notice (`2484-2492`) and the manual filter (`2497`) can never run. The agent's lay-up intent cannot influence the Night pass, and the field is write-never-read-true.
- **Exact fix:** honour the field (set `automatic = false` when any machine requests lay-up) and add a run-config opt-out, or delete the dead branch and the field.
- **Positive regression (if honoured):** a machine with `layUpRequested: true` is laid up even outside the automatic policy; one without is left alone under the manual policy.
- **Negative regression (if deleted):** the automatic freezing-season lay-up is unchanged.

---

## Non-findings / verified sound

- Capacity counts only delivered, serviceable, non-laid-up machines minus
  grounded ones (`capacity.ts:391-413`), so breakdowns, repair downtime,
  lay-up and undelivered purchases all rebind slots.
- `applyMachineWear`, `rollBreakdown`, `machineGrounded`, `repairQuoteCents`,
  `repairPartsDelayDays` and `MACHINE_LAY_UP_NOTICE` all have live callers
  (stage 1-6).
- Repair is once-keyed and cash-reconciled (`machinery-repair.ts:413-452`).
- Lay-up is not gated to `realism_v1`; it runs in a standard season whenever
  `isFreezingSeason` (`machinery-system.ts:2476-2479`).
