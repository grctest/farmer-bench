# Capacity-rebind farmer — readiness audit index

Scope: one narrow systems lens — **does buying a machine, hiring crew, or booking a contractor actually rebind the public tool surface and the scheduler's dispatch slots?** The audit adopts a fixed-`--seed 1` persona that plays through the public dispatcher, reads capacity before purchase, buys/hires through tools, re-reads capacity in the same and a fresh session, and contrasts dispatch counts across baseline and purchased arms over a 365-day season. It does not audit broad farm profitability, home life, succession, or unrelated tech trees. No live model provider was invoked; no `src/`, `tests/`, or `lat.md/` file was modified.

## Probe setup

All observed results below were produced by actually running the repository with the working Bun (`export PATH="/workspace/.tools:$PATH"`) and a unique data dir (`export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-03`). Probe scripts were written only under `/tmp/opencode/probe-interaction-03/` and import absolute source paths from `/workspace/farmer-bench/src`; they are research artifacts, not repository code. No value below was hand-authored.

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phase advances, clock `day 2 / morning`, `stateHash e4f7b0d0…` |
| Discovery | `bun /tmp/opencode/probe-interaction-03/discover.ts` | opening observation `capacity {machineSlots:10, crewSlots:1}`; `get_action_capacity` `crew:1, machines:10, trucks:1`; 10-machine fleet, 1 truck machine |
| Core rebind | `bun /tmp/opencode/probe-interaction-03/probe-capacity.ts` | buy used `utility_tractor_75`: fleet 10→11, machines slot 10→11 in the **same and a fresh session**, cash −1,470,000; hire: crew 1→2, observation `crewSlots:2`, `schedulableCrew:1`; buy `grain_truck_second`: truck-equipment 1→2, `trucks` slot stays **1** |
| Dispatch throughput | `bun /tmp/opencode/probe-interaction-03/probe-throughput.ts` | baseline (crew 1): 1 order active, 1 progressed, 1 complete; hired 2 (crew 3): 3 active, 3 progressed; bought 1 machine (crew 1): still 1 active, 1 progressed |
| One-hire + truck contrast | `bun /tmp/opencode/probe-interaction-03/probe-hire1.ts` | crew 1 → 1 active; crew 2 → second order `OK:queued` (active 1, queued 1); crew 3 → 2 active; second truck raises fleet 10→11 (`M-11`, `equipmentId grain_truck_second`) but `trucks` stays 1 |
| Contractor seam | `bun /tmp/opencode/probe-interaction-03/probe-contractor.ts` | `get_contractor_market` OK; `hire_contractor service=till acres=5` OK, cost 1,295, work orders 0→1, `crew/machines/trucks` unchanged |
| Full-year evidence | `bun /tmp/opencode/probe-interaction-03/probe-year.ts` | baseline 365 days / 1460 ticks, hash `5be0f980…`, cash 9,245,640, fleet 10→serviceable 9 at year end; purchased arm (machine + 2 hires) bankrupts day 129 / tick 516, cash −2,260,070, start `crew:3, machines:11` |
| Scripted reference | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 1, `Canonical JSON does not allow values of type undefined` (adjacent) |

## Stage documents

1. [Orientation](01-orientation.md) — can the agent see capacity slots and the enabling purchase tools before it invests?
2. [Baseline capacity](02-baseline-capacity.md) — does `capacityResourcesForState` derive resources from live state rather than a constant?
3. [Phase capacity](03-phase-capacity.md) — does `phaseCapacity` reflect live resources, and where is it called on the dispatch path?
4. [Capacity purchase](04-capacity-purchase.md) — do `buy_machine` / `hire_worker` / `hire_contractor` mutate state and feed the capacity computation?
5. [Rebinding](05-rebinding.md) — does a re-read (same and fresh session) show expanded slots rather than a session-start snapshot?
6. [Default fallback](06-default-fallback.md) — is `DEFAULT_CAPACITY_RESOURCES` a floor/fallback or a frozen override?
7. [Throughput check](07-throughput-check.md) — do more orders actually dispatch and settle after a purchase?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year produce observable rebinding evidence?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `capacityResourcesForState` sets `trucks: base.trucks`, so the truck slot is frozen at `DEFAULT_CAPACITY_RESOURCES.trucks = 1` even after buying a second truck; haul dispatch stays at one slot.
2. **Medium** — the first hire does not expand the tool-visible dispatch slot (`schedulableCrew` stays 1 at crew 2), and `Observation.capacity.crewSlots` (2) disagrees with `get_action_capacity.schedulableCrew` (1).
3. **Medium** — the scheduler tick system calls `phaseCapacity` with the session-start base and never consumes its resource-derived fields; only `runScheduler` recomputes live resources.

**Verified non-finding:** the prompt's suspected Critical seam — capacity resources frozen at `DEFAULT_CAPACITY_RESOURCES` so purchases never rebind — is **not present** in this tree. Machine purchases rebind machine slots in both the same session and a fresh session (10→11), crew hires rebind direct crew (1→2/3), and the baseline year's machine slot drops 10→9 as fleet condition decays, proving per-phase live recomputation.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/scheduler.md#Crew capacity caveat`, `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/machinery-labor.md#Machinery wear`, `lat.md/tools#Dispatcher sessions`, `lat.md/tools#Observations`, `lat.md/tool-domains#Schema fallbacks`, `lat.md/simulation#Tick ordering`, `lat.md/runner-scripts#Scripted farm driver`, `lat.md/validity-evidence#Baselines`, `lat.md/agent-readiness#V2 re-analysis (current implemented state)`.
