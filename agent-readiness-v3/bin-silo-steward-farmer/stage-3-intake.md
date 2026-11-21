# Stage 3 — Intake (capacity bounds, mixing losses, discipline)

## Intended behavior (design)

`lat.md/crop-operations#Crop operations#Hauling and storage` says `storageCapacityAvailable` bounds intake and `binMixingSpoilageShare` grades mixing losses; `lat.md/machinery-labor#Machinery, labor, and stores#Inputs and upkeep` covers bin capital. An agent should be refused (not silently overfill) when a bin is full, and commingling wet and dry grain should carry a real loss on the way to sale.

## What works now

- `store_grain` (`src/farmbench/tools/registry/storage.ts:1002-1277`) is registered and enforces: lot/structure existence, a grain-handling profile (`GRAIN_HANDLING_PROFILE_UNAVAILABLE`), bu unit + grain/oilseed class (`NON_GRAIN_STORAGE_PROFILE`), positive quantity (`:1068-1077`), and available capacity via `storageCapacityAvailable` (`:1079-1086`, `:1152-1165`). Over-capacity returns `UNSAFE_STORAGE` with `capacityShortfallBu` and an overflow-haul preview (`move` path `:707-753`).
- The mixing gate is live: `binMixingDecision` (`src/farmbench/engine/storage-logistics.ts:427-454`, limit `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2` at `:412`) compares a new lot's moisture against resident lots; over-spread returns `BIN_MOISTURE_SPREAD` (`storage.ts:1176-1201`).
- **Probe (`F-04`, seed 1):** storing a 22% lot into a bin holding 35% and 13% residents returned `BIN_MOISTURE_SPREAD`, `spreadPct:13`, with the resident moistures listed. A zero-quantity lot was refused with `VALIDATION_ERROR`. Both gates are real, not no-ops.
- At sale, commingled spread is priced through `binMixingDockageCents` (`src/farmbench/engine/elevator.ts:293-310`, live at `src/farmbench/tools/registry/logistics.ts:717-743`), so mixing has a downstream cash consequence even when the hard gate is bypassed (e.g. by injecting state or by spread accruing after storage).

## What is broken / missing now

- **BS-04 (Medium): the documented "mixing loss" helper is dead.** `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts:460-466`) has no live caller (full-tree grep). The same is true of `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:663-680`), which would downgrade a bin's grade on spread. The actual behavior is a *hard refusal* at intake plus a *dockage* at settlement — not the graded spoil-share the design doc describes. `lat.md/crop-operations#Hauling and storage` therefore overstates what is wired.
- **BS-07 (Medium): the starter bin cannot hold a representative harvest.** The opening `grain_bin_hopper` is 1,000 bu (`src/farmbench/engine/scenario.ts:48-55`) on a 40-acre field (`:364-367`). A representative 40-acre corn harvest (≈1,343 bu in the related `drydown-moisture-farmer` seed-1 probe) exceeds it, so the steward cannot bin the whole wet lot to start holding clocks; `store_grain`/`move` returns `UNSAFE_STORAGE` with an overflow-haul preview (bin capital is out of scope for this persona).
- **Note on probe:** the author's un-irrigated seed-1 harvest lot rounded to 0 bu, which `store_grain` correctly refuses (`only positive-quantity grain lots can be stored`); this confirms the guard but is not a representative size case. The capacity finding is from code + cross-audit probe.
- Wet-holding clocks do not start at harvest; they only start when a wet lot is stored (stage 4 / BS-07), so "intake discipline" is the only way to begin a clock.

## Exact fixes

1. Wire `binMixingSpoilageShare` into the Night shrink pass in `src/farmbench/engine/market-system.ts:206-283` for bins whose co-located lots exceed the spread, or update `lat.md/crop-operations#Hauling and storage` to state that mixing is a refusal gate + settlement dockage and mark the helper as a published lookup.
2. Wire `binGradeAfterMixing` into `src/farmbench/tools/registry/logistics.ts` settlement (`effectiveGrade` near `:669`) so commingled bins actually lose grade, not just cash dockage.
3. Give the opening bin a capacity consistent with a 40-acre harvest, or expose a tool path to lease/build bushel capacity without leaving the persona's scope, so the steward can bin a full lot and start its clock.
