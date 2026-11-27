# Stage 7 — Spatial health

## Question

Does a committed zone change spatial health as documented, once only?

## Intended contract (docs)

`lat.md/engine-support.md#Zone commits and spatial health` (lines 55–59): zone completion and spatial nutrient/spray health commit work into state; `applyZoneDECommit` applies directed-enterprise zone effects, and `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` and the spatial health readers bound nutrient burn. `lat.md/spatial-internals.md#Cell nutrient and spray health` (lines 43–47): `applyFertilizerToZones`/`applyManureToZones` spread nutrients into zones, with burn thresholds and setback/buffer masks. `crop-zone-commit.ts:5-9` says D/E effects are applied exactly one zone at a time and are idempotent via `committedZones`.

## What works

- The live D/E call chain is real: `scheduler/index.ts:472` calls `applyZoneDECommit` for each newly completed zone inside the commit loop, and `:1225-1237` fans out unzoned D/E orders over field zones at completion. `applyZoneDECommit` (crop-zone-commit.ts:90-471) dispatches plant/harvest/fertilize/spray/irrigate/terminate to the zone kernels.
- Per-zone isolation works in the probe: a zoned `fertilize` commit on Z-01 changed only Z-01's soil nitrate (`50 → 162.09`), leaving Z-02 at `50` (probe `composition.ts#spatialHealth`). `writeZonePlots` records a `zoneApplicationLogs` entry keyed `WO-FERT-TEST:Z-01`, which is the audit trail the docs imply.
- Zone spillover is live and deterministic: `applySpilloverProducer` (`crop-zone-commit.ts:628-671`) feeds `spreadPestZoneToZone` with hash draws and is called from the D/E branches; it no-ops for fewer than two zones, so the seed-1 single-zone field is unchanged.
- The spray PHI block is per-zone (`crop-zone-commit.ts:402-427`): a sprayed zone gets its own `pesticidePhiUntilDay/Year`, so neighbors can harvest while that zone waits — a real spatial-health effect, not a notice.

## What is broken or missing for an AI agent

- **`applyZoneDECommit` has no internal idempotency guard for nutrient/spray effects.** Its doc claims idempotency via `committedZones`, but the function never checks `order.committedZones`. Probe `composition.ts#spatialHealth`: calling it a second time on the already-committed Z-01 with the same order raised nitrate `162.09 → 274.17` and changed state (`reapplyChangedState: true`), i.e. the nutrient was applied twice. `consumeFertilizer`/`consumeSpray` (`crop-zone-commit.ts:551-621`) would likewise debit inventory twice on re-entry.
- **A simple `committedZones` guard cannot be dropped in naively.** At the live call `scheduler/index.ts:472`, `committed` was already stamped at `:459`, so `order.committedZones` *includes* the current zone. Adding `if (committedZones.includes(zoneId)) return state` at the top of `applyZoneDECommit` would make every live D/E effect a no-op. The idempotency key must be an applied-marker in state (e.g. the existing `zoneApplicationLogs[workOrderId:zoneId]`), not the in-memory commit bit.
- **Re-entry changes spatial health but the agent cannot see it.** `get_zone_detail` shows pest/disease levels but no nutrient/spray health deltas, no `zoneApplicationLogs`, and no burn threshold readout (stage 1). The spatial-health contract is observable only by reading engine state directly.
- **Nutrient/market tech trees are otherwise out of scope** per the prompt; no audit was made of them except where zone commits changed zone soils.

## Fix

1. Add an applied-marker guard inside `applyZoneDECommit`: before any zone mutation, check `field.zoneApplicationLogs?.[\`${order.id}:${zoneId}\`]` (and a similar per-zone marker for irrigate/plant/harvest) and return the input state unchanged if present. Do **not** key on `order.committedZones`, because the caller passes a pre-stamped order.
2. Return a typed result from `applyZoneDECommit` (state + applied flag + event) so a duplicate attempt is visible as a no-op rather than a silent double application.
3. Surface per-zone `zoneApplicationLogs`, nutrient/spray deltas, and burn-threshold status in `get_zone_detail` / `get_zone_alerts` so the agent can verify spatial health changed once.

## Evidence citations

`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471` (doc `:85-89`, fertilize `:320-370`, consume helpers `:551-621`, spillover `:628-671`); `src/farmbench/engine/scheduler/index.ts:472`, `:1225-1237`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones/#applySprayToZones/#N_BURN_RATIO_TRIGGER`; `--seed 1` probe fields `spatialHealth.nitrateZ1AfterFirst`, `nitrateZ1AfterSecondCall`, `hasZoneApplicationLogs`.
