# Findings and fixes: `forage_cutter`

No Critical or High finding is established from source. Runtime is not re-probed.

## FC-01 - Full storage blocks baling, not mowing/raking (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/forage.ts:1234-1245` (mow via `beginForageCut`, no
  storage read), `:1253-1265` (rake, no storage read), `:1282-1323` (bale checks storage
  and emits a blocked notice).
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
- **Why it matters:** winter wear is far above the documented figure.
- **Fix:** use 2, or apply as `1 + COLD_WEAR_MULTIPLIER` / rename; pin with a test.
- **Positive regression:** freezing wear == 2 x base.
- **Negative regression:** in-season stays 0.5 x.

## FC-03 - No six-exposure cap; automatic lay-up bypasses request (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582`, `:2405`.
- **Why it matters:** documented cap and tool intent are not the authority.
- **Fix:** cap exposures at six and gate automatic lay-up on `layUpRequested`.
- **Positive regression:** seventh freeze night -> notice only.
- **Negative regression:** requested lay-up posts one 8,500c line.

## FC-04 - Cutter-specific settings (height/conditioner/windrow) unwired (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:92-105` (no cutter setting
  kinds); `machinery-configure.ts:382-415` (only generic args).
- **Why it matters:** a bad cutting height or windrow width cannot be set, so the "bad setting
  disclosed before acreage is cut" gate has nothing to disclose.
- **Fix:** if these are intended, add them as persisted settings and fold them into
  `forageBaleQualityFactor`; otherwise document that they are out of scope.
- **Positive regression:** configured height is echoed in status.
- **Negative regression:** out-of-range height is refused with `VALIDATION_ERROR`.
