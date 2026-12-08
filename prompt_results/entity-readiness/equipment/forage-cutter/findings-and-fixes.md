# Findings and fixes: `forage_cutter`

No Critical or High finding is established from source. Runtime is not re-probed.

## FC-01 - Full storage blocks baling, not mowing/raking (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/forage.ts:1234-1245` (mow via `beginForageCut`, no
  storage read), `:1253-1265` (rake, no storage read), `:1282-1323` (bale checks storage
  and emits a blocked notice).
- **Re-verified:** `forage.ts:1234-1245`, `:1253-1265`, `:1282-1323` still match
  (source-verified); `beginForageCut` (`forage.ts:476-566`) has no storage read either.
- **Why it matters:** an agent can mow and rake into a full store, burning diesel and hours
  on material that cannot be baled; the blockage surfaces only later.
- **Fix:** check `forageStorageAvailableKg` (or the bale capacity read) before `beginForageCut`
  and before rake, refusing with the same next-storage/action payload the bale path uses.
- **Positive regression:** storage has room -> mow succeeds.
- **Negative regression:** storage full -> `FORAGE_BALE_BLOCKED`-style refusal at mow with
  `enablingTool` to add storage, and no cut begun.

## FC-02 - Cold-season wear is 8x warm, not 2x (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts:180-181`;
  `src/farmbench/engine/machinery-system.ts:449-451`.
- **Re-verified:** `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) and
  `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` (`machinery-system.ts:449-451`) still
  give 8x warm-season wear (source-verified).
- **Why it matters:** winter wear is far above the documented figure.
- **Fix:** use 2, or apply as `1 + COLD_WEAR_MULTIPLIER` / rename; pin with a test.
- **Positive regression:** freezing wear == 2 x base.
- **Negative regression:** in-season stays 0.5 x.

## FC-03 - No six-exposure cap; automatic lay-up bypasses request (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582`, `:2405`.
- **Re-verified:** `applyMachineLayUp` still hardcodes `const automatic = true`
  (`machinery-system.ts:2404-2405`), and `applyMachineColdExposure` still has no
  six-night annual cap - `coldExposureCount` only discounts the loss
  (`:2574-2582`) (source-verified).
- **Why it matters:** documented cap and tool intent are not the authority.
- **Fix:** cap exposures at six and gate automatic lay-up on `layUpRequested`.
- **Positive regression:** seventh freeze night -> notice only.
- **Negative regression:** requested lay-up posts one 8,500c line.

## FC-04 - Cutter-specific settings (height/conditioner/windrow) unwired (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:92-105` (no cutter setting
  kinds); `machinery-configure.ts:382-415` (only generic args).
- **Re-verified:** `calibrationKindsForMachine` still maps `mower` to
  `['mower','tyres']` only (`machinery-logistics.ts:92-105`); no cutting-height,
  conditioner or windrow setting exists (source-verified).
- **Why it matters:** a bad cutting height or windrow width cannot be set, so the "bad setting
  disclosed before acreage is cut" gate has nothing to disclose.
- **Fix:** if these are intended, add them as persisted settings and fold them into
  `forageBaleQualityFactor`; otherwise document that they are out of scope.
- **Positive regression:** configured height is echoed in status.
- **Negative regression:** out-of-range height is refused with `VALIDATION_ERROR`.

## New findings (enhancement pass)

## NEW-01 - Mow/rake completion silently no-ops on refusal (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/forage.ts:1234-1245` (mow returns
  `cut.ok ? cut.state : state` with no notice), `:1246-1265` (rake returns
  `state` when no windrow exists), refusal reasons at `forage.ts:440-473`
  (`NO_FORAGE_STAND`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`); the order is
  already `complete` when the scheduler calls the completion
  (`scheduler/index.ts:2393-2428`), and only the bale-block path requeues and
  reverses costs (`:2429-2448`).
- **Why it matters:** a dispatched mow/rake order consumes diesel, wear, engine
  hours and crew time, then `beginForageCut` can refuse (field already cut this
  year, another windrow already contained, record cap) and the completion
  silently returns the input state. The agent sees a completed order with no
  forage record and no rejection code.
- **Fix:** return a result envelope from `applyForageWorkOrderCompletion` (or
  emit a coded notice) and requeue/reverse costs like the bale-block path when
  `beginForageCut` refuses.
- **Positive regression:** a mow on a valid stand creates one curing windrow
  and one cost line.
- **Negative regression:** a second mow in the same year leaves cash/wear
  unchanged and returns `NO_FORAGE_STAND` with an enabling tool.

## Enhancement pass summary

- FC-01: Confirmed (Medium). FC-02: Confirmed (Low). FC-03: Confirmed (Low).
  FC-04: Confirmed (Low).
- Corrected: none. Invalidated: none. Superseded: none. Needs-runtime: none.
- New: NEW-01 (Medium).
- Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new.
