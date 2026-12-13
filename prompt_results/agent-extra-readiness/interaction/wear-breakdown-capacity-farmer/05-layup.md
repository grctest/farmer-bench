# Stage 5 - Lay-up

Prompt stage 5: in a freezing season, does `MACHINE_LAY_UP_NOTICE` and its cost
post at all in a standard season?

## What works

- `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (`machinery-system.ts:2393`) is
  emitted by the Night pass at `2580-2588` with the 8,500-cent storage-prep cost
  already posted as `repairs` debit / `cash` credit (`2529-2546`;
  `MACHINE_LAY_UP_COST_CENTS` `2392`).
- The pass is **not** gated to `realism_v1`: it runs whenever the clock is at
  Night and `isFreezingSeason(clock.day)` (day <= 45 or >= 330, or cold
  temperature - `machinery.ts:1589-1594`), which happens in a standard season
  (`machinery-system.ts:2476-2479`; call site in the Night branch `676-680`).
- Lay-up removes capacity: `machineLaidUpForYear` excludes the machine from
  `capacityResourcesForState` (`capacity.ts:396`, `444`) and from dispatch
  (`machine-capability.ts:175`). It also protects the machine from cold-soak
  condition loss (`machinery-system.ts:2624+`; `layUpProtectionActive`
  `2423-2440`).
- It is reversible through tools: `lay_up_machine`
  (`tools/registry/machinery-logistics.ts:1567-1730`), a paid return to service
  (`1810+`) and a free draw-out of storage (`1943+`).

## What is broken or missing

1. **WB-02 - the manual branch is dead.** `applyMachineLayUp` starts with
   `const automatic = true;` (`machinery-system.ts:2477`). The `else` branch
   (`2480-2493`, including the `NOT_REQUESTED` notice) and the
   `if (!automatic && machine.layUpRequested !== true) continue;` filter
   (`2497`) are unreachable. `layUpRequested` is never written `true` anywhere:
   the tool writes `false` (`machinery-logistics.ts:1713`) and the Night pass
   writes `false` (`machinery-system.ts:2554`). The field and notices are dead
   code, and the agent's lay-up requests cannot influence the Night pass.
2. **WB-03 - lay-up can charge repeatedly.** The Night pass lays up every idle,
   unprotected machine and posts 8,500 cents with no once-key
   (`machinery-system.ts:2494-2546`). The free draw-out tool clears `laidUp`
   (`machinery-logistics.ts:1943+`), which clears `layUpProtectionActive`; the
   next freezing Night lays the same machine up again and posts another 8,500
   cents. An agent that needs a machine during winter can be charged every time
   it draws it out, with no annual cap.
3. **The automatic pass takes every idle machine**, whether or not the agent
   wants it stored, and (for a sprayer) stamps `sprayerLayUp` which the docs say
   blocks spraying for that year (`machinery.ts:152-163`;
   `machinery-logistics.ts:1572`). With `layUpRequested` dead there is no
   consent or opt-out at Night.

## Fix

- Remove the dead `automatic` branch and the `layUpRequested` field, or honour
  the field: `automatic = false` when the agent has requested lay-up, and skip
  machines the agent has not requested when a `layUpPolicy: 'manual'` run
  config is set (WB-02).
- Add an annual once key to the lay-up posting, for example
  `lay-up:${machineId}:${yearIndex}`, so draw-out and re-lay-up cannot charge
  twice in a year (WB-03).
- Respect a `sprayerStillNeeded` signal or only auto-lay-up when the machine is
  not bound to any planned spring order.
