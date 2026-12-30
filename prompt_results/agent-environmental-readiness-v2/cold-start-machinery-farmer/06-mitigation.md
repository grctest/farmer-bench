# 06 — Mitigation: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

**Stage question:** which mitigations exist, are they reachable, and do they change the
outcome?

**Evidence classes:** `doc-verified` (`lat.md/machinery-labor.md`, "Shop, parts and preventive
maintenance"), `source-verified` (`src/farmbench/tools/registry/machinery-logistics.ts`,
`src/farmbench/engine/machinery-system.ts`), `runtime-probed`
(`probes/probe-cold-start.seed1.out` → `mitigation`, `coldExposureNight`, `coldWear`).

## The mitigation catalogue

| Route | Tool | Works? | Notes |
|---|---|---|---|
| Winter-grade diesel | `refuel {source:'pump', grade:'winter'}` | **yes, but** | Only source of winter grade; premium per L; blocked on a full tank; top-up loophole |
| Winter-grade via yard | `refuel {source:'yard'}` | no | Yard deliveries always arrive summer-grade |
| Lay up for winter | `lay_up_machine` | yes | 8,500 c, needs `machine_shed` free space (3,000 sq ft / 200 = 15 slots vs 10 machines), covers this + next year |
| Return to service | `unlay_machine` / `draw_machine_from_layup` | yes | also 8,500 c |
| Warm / pre-heat | — | **none exists** | no block-heater, no warm-up action anywhere in `src/farmbench/tools` |
| Advisory winterisation | `machineWinterisationDue` / `winterisationDue` | **never fires** | opt-in flags; `createStandardSystems` calls `createMachinerySystem()` with no calibration flags (`src/farmbench/engine/systems.ts:269`); `lat.md/machinery-labor.md` confirms |
| Avoid the cold | don't schedule cold work | yes | but see the day-1 auto lay-up below |

## What works (runtime)

- **Lay-up protects the machine.** `applyMachineColdExposure`
  (`src/farmbench/engine/machinery-system.ts:2721`) skips any machine with
  `layUpCoverActive(...)`, which requires `laidUp: true` and a standing shed
  (`structure.condition > 30`). One freezing Night on an unprotected `row_crop_tractor_150`
  cost **2.84 condition points** (55 → 52.16) plus a `MACHINE_COLD_EXPOSURE` notice; a covered
  machine loses 0.
- **Cold soak is real NAV.** At the opening condition, 2.84 points is worth roughly
  78,646 c (utility tractor) to 260,333 c (combine) of resale value; across the ten machines
  it is ~106,545 c per unprotected freezing night. The annual cap is
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts:1684`), and the loss decays
  `1 / (1 + count*0.25)` per successive night.
- **Winter diesel clears the gate.** After `refuel {source:'pump', grade:'winter'}` the
  machine reported `winterDiesel: true, coldStartRiskPct: 0`, and `activate_work_order` then
  returned `OK` (with `trafficOverride` for the frozen soil).
- **Lay-up is a paid tool with a dry-run preview** (`lay_up_machine`,
  `machinery-logistics.ts:1529`) that reports `daysUntilFreeze` and the 8,500 c cost.
- **Automatic Night lay-up exists** (`applyMachineLayUp`, `machinery-system.ts:2599`) and
  charges 8,500 c per machine, but see below.

## What is broken or missing

1. **The automatic lay-up fires in spring.** `applyMachineLayUp` uses
   `isFreezingSeason(clock.day)` with no temperature. At the first Night of a fresh seed-1
   run (1 March) it laid up **all 10 machines** and posted ten 8,500 c debits
   (`runtime-probed`). The agent then pays 8,500 c per machine again to `unlay_machine`
   before it can work. Net cost of the misfire: 170,000 c (~$1,700) on day 1.
   See `02-freezing-detection.md`; this is F-01.

2. **Full tanks block winter fuel, and there is no drain.** `refuel` returns `TANK_FULL`
   with "a full tank cannot take a fuel load; burn fuel before switching grade". Opening
   tanks are full (70/70, 250/250, 500/500, 300/300) and every yard refuel tops up to full.
   The agent must pre-plan by burning fuel, or find the loophole.

3. **Pump top-up loophole.** 200 L summer + 20 L winter from the pump → `winterDiesel: true`.
   The whole tank is re-stamped. (`runtime-probed`; fix in `03-cold-start-risk.md`.)

4. **No warm-up action.** There is no block heater, no pre-heat, and no partial mitigation
   between "lay the whole machine up" and "buy winter fuel". The prompt's "warm" branch has
   no tool surface at all.

5. **`machineWinterisationDue` is inert in a standard run.** Both opt-in flags
   (`machineWinterisationGateEnabled`, `partsLeadTimeSettlementEnabled`) are off in
   `createStandardSystems`, so the only advisory that would tell the agent winterisation is
   due never fires (`lat.md/machinery-labor.md` even says so). The agent gets no
   "unwinterised machine on a cold snap" notice.

6. **Cold soak has no diminishing warning.** `MACHINE_COLD_EXPOSURE` fires once per machine
   per day with the loss already booked. There is no pre-loss warning that tonight will freeze
   (the `winterisation` block in `buildObservation` covers burst pipes, not machinery cold
   soak).

## Fixes

- Fix the calendar band, then decide whether the Night pass should lay up automatically at
  all: if it does, it must use the temperature-driven `isFreezingSeason(clock.day, temp)` and
  should skip machines the agent has scheduled work for.
- Add a real grade-switch path (`drainFirst` flag on `refuel`, priced as fuel disposal), or
  charge the cost of displacing summer diesel into the tank.
- Close the pump top-up loophole (single grade authority for the tank).
- Promote the winterisation advisory out of the opt-in flags, or add a
  `daysUntilFreeze + summerDieselOnBoard` advisory to the observation so the agent can plan
  before the freeze instead of reacting after the first cold night.
