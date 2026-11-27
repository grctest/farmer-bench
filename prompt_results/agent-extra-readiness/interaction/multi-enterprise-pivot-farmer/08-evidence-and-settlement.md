# Stage 8 — Evidence and settlement

Persona step: summarize the fixed-seed probe and decide whether the pivot was real or cosmetic.

## Runtime probe method (label: runtime-probed)

No Bun binary is installed in this tree. Probes ran under Node 26 with `--experimental-strip-types`, a `globalThis.Bun` shim for catalog JSON I/O (`Bun.file().json()`, `Bun.Glob().scan()`), and an `--experimental-loader` alias mapping `bun:sqlite` to a non-invoked stub. No persistence, provider or live model calls were made. All reported tool results are dispatcher envelopes from `invokeTool`.

Probe sequence and observed results:
1. `createRun({seed:'1'})` → opening clock `{yearIndex:0, day:1, phase:'morning', ticks:0}`.
2. `createSession(run)` → `get_observation`: `domains [farm,livestock,machinery,storage]`, `noticeCount 0`, `opportunities 8`.
3. `record_farm_plan(...)` → `OK FARMPLAN-0-1` (margin 4,000,000¢).
4. `buy_livestock({speciesId:'beef_cow_calf',head:10})` → `OK H-002` (1,500,000¢).
5. `manage_bees({action:'establish'})` → `OK B-001` (20,000¢).
6. `buy_machine({equipmentId:'utility_tractor_75'})` → `OK M-1` (2,800,000¢, leadTimeDays 0).
7. `buy_land({parcelId:'river_bottom_80'})` → `INSUFFICIENT_FUNDS` (42,432,000¢ required vs 5,675,000¢ cash).
8. `record_farm_plan({amend:true,...})` → `OK FARMPLAN-0-2`, `revision 1`, `supersedes FARMPLAN-0-1`.
9. `activeDomains` after pivot → `[farm,livestock,apiary,bees,machinery,storage]`; `domainCapabilityMap` lacked `bees`; `get_farm_plan_status.current.id === 'FARMPLAN-0-2'`; `get_observation.domains` matched the new set.

## Settlement assessment

The pivot is **not cosmetic**: three concrete purchases mutated real state, grew derived domains, and the amended plan superseded the baseline. The land purchase was **blocked by a real price gate**, and no land domain exists to grow. System-set invariance is structural (source-verified) rather than pivot-time asserted.

## Fix priorities

See `findings-and-fixes.md`: (1) add `bees`/`farm`/`land` capability entries or correct the persona's land expectation; (2) enforce `assertSameSystemSet` even with explicit systems; (3) surface capability/plan slices in `Observation`.
