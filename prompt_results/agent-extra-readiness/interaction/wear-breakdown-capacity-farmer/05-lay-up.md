# Stage 5 — Lay-up

**Question.** In a freezing season, does `MACHINE_LAY_UP_NOTICE` and its cost post
at all in a standard season?

**Docs consulted.** `lat.md/machinery-labor.md#Acquisition and auctions`
("MACHINE_LAY_UP_NOTICE signals seasonal lay-up"; "The public `lay_up_machine` tool
now sets `layUpRequested` and lays machines up in `standard` runs via the shared
night pass"; "applyMachineOdometer runs in ... unconditional night pass in every
ruleset"), `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`
(winterisation is advisory), `lat.md/scheduler.md#Capacity` (laid-up units are not
serviceable).

## What works (source-verified)

- `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` is declared in
  `src/farmbench/engine/machinery-system.ts#...` (line 2359) and has **live callers in
  both paths**:
  - Tool: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`
    (`lay_up_machine`, order 72.8) emits the code at line 1699.
  - Night: `machinery-system.ts#applyMachineLayUp` emits it at line 2546.
  Both run in standard runs; there is no `realism_v1` gate on either path.
- The cost is real, not notice-only. `MACHINE_LAY_UP_COST_CENTS = 8_500` (line 2356)
  is posted as a `repairs` debit / `cash` credit: in the tool at
  `machinery-logistics.ts` lines 1642–1658, and in the Night pass at
  `machinery-system.ts#applyMachineLayUp` lines 2495–2512. Live caller chains:
  registry → dispatcher → `layUpToolEntry.invoke` → `postLedgerEntry`; and
  `createMachinerySystem#run` → `applyMachineLayUp` → `applyEffects#post`.
- The protective seam is stamped (`laidUp`, `layUpYearIndex`,
  `layUpThroughYearIndex = yearIndex + 1`, `layUpStructureId`, `layUpDay`,
  `sprayerLayUp` for sprayers) and cold-soak damage is skipped while
  `layUpProtectionActive`/`layUpCoverActive` hold (lines 2388–2419). Capacity removes
  the slot via `capacity.ts#capacityResourcesForState`'s `machineLaidUpForYear`
  filter (line 377) and binding gates in `machine-capability.ts` (line 173),
  `registry/machinery-configure.ts` (line 91), and
  `registry-work-order-activation.ts` (line 1331).
- The tool path is immediate: `layUpToolEntry.invoke` stamps `laidUp` and posts cash
  in the same call (no Night deferral), checks covered-shed capacity, busy orders
  and cash, supports `dry_run`, and refuses re-lay-up in the same year
  (`ALREADY_LAID_UP`). The Night auto-path skips a machine already protected this
  year, so no double post occurs.

## What is broken or missing for the agent

- **F3 (Medium) — documented seam is dead; automatic charge is not agent-controlled.**
  `lat.md/machinery-labor.md#Acquisition and auctions` says the public tool "sets
  `layUpRequested` and lays machines up in `standard` runs via the shared night
  pass" and the acquisition section frames lay-up as an agent signal. The current
  source contradicts this:
  - `layUpToolEntry.invoke` sets `layUpRequested: false` (line 1666) and posts the
    cost directly; it does not enqueue a night request.
  - `machinery-system.ts#applyMachineLayUp` starts with `const automatic = true`
    (line 2443). The `else if` branch that would read `machine.layUpRequested ===
    true` (lines 2446–2459) is unreachable dead code. Any idle, serviceable machine
    in a freezing season with a covered shed is laid up and charged 8,500¢
    automatically, whether or not the agent asked.
  The finance consequence is real, but the agent cannot pre-price or avoid it via
  the documented `layUpRequested` signal; the only levers are keeping a machine busy
  or having no covered shed. This is doc/source drift plus a dead seam.
- Cross-year nuance (informational): `machineLaidUpForYear` checks only
  `layUpYearIndex === yearIndex`, while `layUpThroughYearIndex = yearIndex + 1`
  keeps cold protection into the next year. A machine laid up late in year N is
  therefore counted as available to capacity in year N+1 even though `laidUp` is
  still true and it remains cold-protected. This does not affect a single 365-day
  run's in-year accounting but is worth noting.

## How to fix

- Either update `lat.md/machinery-labor.md#Acquisition and auctions` to describe the
  current tool-posts-directly + automatic-night behaviour, **or** make the night
  path honour `layUpRequested` (set `automatic = false` / read the flag the tool
  writes) so a paid lay-up is an explicit agent decision and the dead `else if`
  branch becomes live. Do not leave both paths charging without a shared once-key;
  today they are mutually exclusive via `layUpProtectionActive`, but a refactor
  should preserve that guard.
- Publish each lay-up posting as an agent-visible ledger line with `enablingTool:
  'lay_up_machine'` so the automatic 8,500¢ charge is traceable in observation.

**Verdict for this stage:** notice + cost ARE live in standard runs (the prior
"notice-only" concern is resolved for cost), but the documented request seam is
dead and the automatic charge is not agent-controlled → F3.
