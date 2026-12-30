# 03 — Lay-up action

## Scope

`lay_up_machine`, `MACHINE_LAY_UP_COST_CENTS`, `MACHINE_LAY_UP_NOTICE`, and the private `applyMachineLayUp` engine pass. Can the agent fog and store a machine at a real cost, and is the action genuinely exposed?

## Expected contract

A winter lay-up tool should be an explicit, priced, state-changing operation. It should be reachable in an interactive phase, verify funds and covered storage, persist enough state to block operations and protect the machine, and emit an actionable Notice. Its engine mutation should have one authority shared by the tool and the automatic Night pass.

Relevant design references: `lat.md/machinery-labor.md` (acquisition/auctions and equipment cross-cutting behavior), `lat.md/tool-domains.md` (schema fallbacks and result codes), and `lat.md/tool-catalog.md` (machinery tool group).

## What works

- `lay_up_machine` is registered at order 72.8 in the machinery tool group, phase `M/A/E`.
- The provider schema accepts `machineId`/`machine_id`, `structureId`/`structure_id`, `dry_run`, `daysUntilFreeze`, and `fuelLitres`.
- A valid call on seed `1`:
  - returned `code: OK`;
  - debited `repairs` and credited `cash` for exactly 8,500 cents;
  - reduced cash from 10,000,000 to 9,991,500 cents for one machine;
  - stamped `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, and `layUpDay`;
  - created a `MACHINE_LAID_UP` notice;
  - protected the machine from later cold exposure.
- Repeated calls return `ALREADY_LAID_UP` and do not charge again.
- The shed lookup enforces the `machine_shed` structure, rejects a missing/failed/full shed, and uses 200 sq ft per implement. Unit tests cover these refusals.
- For a sprayer, the action writes `sprayerLayUp` with `tankDrained`, `chemicalSegregated`, and the year. If the sprayer has recorded boom residue, the action calls `drainSprayerForLayUp` and emits `SPRAYER_BOOM_DRAINED`.
- `MACHINE_LAY_UP_NOTICE` is `MACHINE_LAID_UP`; both the tool and the Night pass emit it. The notice mapping points to `unlay_machine`.

## What is broken or missing

### 1. `applyMachineLayUp` is private and duplicated by the tool

`src/farmbench/engine/machinery-system.ts#applyMachineLayUp` is not exported. The public tool in `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` re-implements the same state mutation inline. The two implementations already differ:

- The tool checks available cash and returns `INSUFFICIENT_FUNDS` before posting.
- The Night pass does not perform that explicit cash check before its `applyEffects` posting.
- The tool has a `dry_run` path; the Night pass does not.
- The tool allows a caller to pass `structureId`; the Night pass only searches for a structure whose id is literally `machine_shed`.
- The tool does not require `outOfService === false`; the automatic Night pass skips out-of-service machines.

This makes the same concept depend on whether the agent acted directly or a Night tick fired.

### 2. The tool is not an explicit winter decision in the live season

Because the automatic Night pass calls `isFreezingSeason(clock.day)` without temperature, it lays up all idle machines on day 1. The explicit tool call is therefore not the only route to storage and is often pre-empted by an automatic 85,000-cent fleet charge. The tool works, but the agent's decision is not the only authority.

### 3. Fogging/fuelling fields are cosmetic or ignored

- `daysUntilFreeze` and `fuelLitres` are advertised in `inputSchema` but are never read by the handler and are not echoed in `ignoredArgs`. A probe sending `daysUntilFreeze: 999` and `fuelLitres: 123` received no echo or warning.
- The action description says "Fog and store", but no fogging fluid, fuel treatment, or fuel cost is posted. The only sprayer-specific state is a boolean drained/segregated record.
- `fuelLitres` appears intended to model a fuel step, but winter diesel is actually a separate refuel/fuel-grade seam. The lay-up tool does not settle or validate it.
- As a result the schema advertises more than the handler does.

### 4. There is a free reversal that duplicates the paid reversal

`src/farmbench/tools/registry/machinery-logistics.ts#drawMachineFromLayupToolEntry` clears `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, shed, day, and sprayer state for 0 cents. `unLayUpToolEntry` performs the same clearing for 8,500 cents. The `MACHINE_LAID_UP` notice points to `unlay_machine`, so an agent following the notice pays when a free registered recovery path exists.

## Evidence

- `source-verified`: `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`, `#applyMachineLayUp`;
- `source-verified`: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`, `#drawMachineFromLayupToolEntry`;
- `runtime-probed` (seed `1`): dry-run, successful lay-up, exact cash/ledger move, repeated-call refusal, unlay charge, free draw, and ignored fields;
- `unit-tested`: unavailable, failed, and full sheds reject without charging; repeated lay-up refuses.

## Stage verdict

**Partially functional.** The public action is exposed, stateful, priced, and protective. It is not the single authority for lay-up, the schema over-promises two inputs, and the automatic path has already applied the action without requiring the tool.

## Recommended fixes

1. Extract and export an engine command:
   - `export function applyMachineLayUp(state: FarmState, clock: SimClock, options?: { machineId?: string; structureId?: string; dryRun?: boolean; reason?: 'manual' | 'automatic' }): { state: FarmState; result: ... }`
   - have both `layUpToolEntry` and the Night pass call it.
2. Make all validation (cash, shed condition/capacity, busy/out-of-service, year stamps, sprayer drain) live in that one command; the tool only maps arguments to the command and maps the result to a wire code.
3. Implement `fuelLitres` as a real winter-fuel precondition and a posted cost, or remove it and `daysUntilFreeze` from `inputSchema`. If retained as ignored metadata, echo them in `ignoredArgs` and register them in the ignored-argument audit.
4. Choose one reversal policy. Either make `draw_machine_from_layup` a deliberately free retrieval and change the notice enabling tool to it, or remove the free path and document the paid `unlay_machine`. The current two-tool split is an avoidable fee trap.
5. Do not run automatic lay-up without a temperature-aware freeze decision; otherwise the public action is not the only day-1 outcome.

