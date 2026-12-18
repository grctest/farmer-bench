# Stage 3 — Lay-up action

Question: can the agent fog and store machines at a real cost?

## What works

- **source-verified** `lay_up_machine` (`layUpToolEntry`, order 72.8, phase `M/A/E`) is registered
  in `machineryToolEntries` (`tools/registry/machinery.ts:2039`,
  `machinery-logistics.ts:1517-1745`). It accepts `machineId`/`machine_id` and
  `structureId`/`structure_id`, refuses unknown machines, a missing or failed shed, a full
  shed, busy machines and insufficient cash, supports `dry_run` (`PREVIEW_ONLY`), and on success
  posts a balanced 8,500-cent `repairs` debit / `cash` credit, sets `laidUp`, clears
  `layUpRequested`, records the shed and year stamps, and emits `MACHINE_LAID_UP`
  (`machinery-logistics.ts:1539-1745`).
- **source-verified** the Night counterpart `applyMachineLayUp` charges the same 8,500 cents and
  uses the same shed footprint (`machinery-system.ts:2442-2565`).
- **source-verified** two reversal tools exist: `unlay_machine` (charges 8,500 cents,
  `machinery-logistics.ts:1751-1875`) and `draw_machine_from_layup` (free,
  `machinery-logistics.ts:1884-1966`).

## Gaps

- **source-verified** the Night pass is hard-coded: `function applyMachineLayUp(...) { const
  automatic = true; ... }` (`machinery-system.ts:2442-2445`). `layUpRequested` is never set to
  `true` anywhere in `src/` (only written `false` at `machinery-logistics.ts:1666` and
  `machinery-system.ts:2520`), so the request path is dead and the `NOT_REQUESTED` notice is
  unreachable. The prompt's own note confirms `applyMachineLayUp` is still private.
- **source-verified** because the pass gates on the calendar band, it stores the whole opening
  fleet on the first Night of the run (day 1 is inside `day <= 45`) and posts 85,000 cents for
  ten machines with no cash check (`machinery-system.ts:2495-2512`), unlike the tool path
  (`machinery-logistics.ts:1611-1620`).
- **source-verified** `lay_up_machine` declares `daysUntilFreeze` and `fuelLitres` in its
  schema (`machinery-logistics.ts:1534-1535`) but never reads or echoes them; the generated
  arg table lists them as handler surface, so the ignored-argument policy treats them as
  honoured (`runner/tool-validation.ts:134-160`).
- **source-verified** no fogging/cylinder-oil/fuel winterisation step is modelled: `fog` appears
  only in the tool description (`machinery-logistics.ts:1525`), and lay-up never sets
  `winterDiesel` (that only comes from `refuel` with a winter grade,
  `machinery-logistics.ts:955, 987`).
- **source-verified** the reversal tools are contradictory: `unlay_machine` charges the storage
  price a second time while `draw_machine_from_layup` clears the same fields for free, and all
  recovery hints name the paid one (`observe-alerts.ts:1684, 4427`;
  `scheduler/machine-capability.ts:181, 630`; `machinery-configure.ts:99`;
  `registry-work-order-activation.ts:1339`).

## Fix

- `machinery-system.ts#applyMachineLayUp`: derive `automatic` from a run-config flag (default
  false) and honour `layUpRequested` (or make the synchronous tool the only path and delete the
  request branch); add the tool's cash guard; pass the live temperature.
- `lay_up_machine`: either implement `daysUntilFreeze`/`fuelLitres` or remove them from the
  schema and the generated arg table; add a modelled fog step with a published cost and set a
  winter-fuel/`winterDiesel` consequence.
- Collapse `unlay_machine` and `draw_machine_from_layup` into one reversal authority and update
  every enabling-tool hint.
