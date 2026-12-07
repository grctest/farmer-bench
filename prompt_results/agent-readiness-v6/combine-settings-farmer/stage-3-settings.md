# Stage 3 — Combine settings

Settings: `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`,
`sieveOpeningMm` on `harvest_field` (`*`); persisted defaults via
`configure_machine` (`M/A/E`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `harvest_field` schema declares all five settings plus aliases `src/farmbench/tools/registry/field-work.ts:647-660`; `configure_machine` `src/farmbench/tools/registry/machinery-configure.ts:421-511` |
| Reachable | Pass | source-verified | `harvest_field` phase `*`; settings are ordinary optional properties of a closed schema (`schemaWithExtraArgs` `src/farmbench/tools/registry/schema-extras.ts:20-46`) |
| Executed | Pass | source-verified | `parseHarvestSettingFields` `src/farmbench/tools/registry-work-order-harvest.ts:56-167` writes them into `effectData`; activation re-checks bounds `src/farmbench/tools/registry-work-order-activation.ts:957-976` |
| Effective | Pass | source-verified | settlement reads `effectData` through `combineLossFromSettings` `src/farmbench/engine/crop-completion-harvest.ts:832-845` |
| Observable | Pass | source-verified | `COMBINE_SETTINGS_LOSS` notice `src/farmbench/engine/machinery-system.ts:1534-1546`; harvest report carries `rotorLossPct`/`crackedGrainPct` `src/farmbench/engine/harvest.ts:154-158` |
| Settled/durable | Pass | source-verified | lot stamped `combineLossApplied: true` `src/farmbench/engine/crop-completion-harvest.ts:1324`; single-writer guard `hasCombineLossApplied` `src/farmbench/engine/harvest.ts:41-45` |
| Repeatable | Pass | source-verified | second harvest re-reads persisted machine `combineSettings` |

## Trace

- Registration/availability: one `harvest_field` entry
  (`src/farmbench/tools/registry/field-work.ts:628`); domain `field_work`, dry-run allowed.
- Handler: `createHarvestWorkOrder` → `parseHarvestSettingFields` →
  `createOperationWorkOrder`; `maybeActivateCropWorkOrder`
  (`src/farmbench/tools/registry-work-orders.ts`).
- Engine mutation: `applyCropWorkOrderCompletion` →
  `applyCropWorkOrderCompletion` harvest branch in
  `src/farmbench/engine/crop-completion-harvest.ts`.
- Scheduler/Night caller: the Night combine-loss pass
  `src/farmbench/engine/machinery-system.ts:1480-1547` runs only on lots that
  were **not** stamped at completion (`hasCombineLossApplied` guard line 1521).
- Persisted state/invariants: `WorkOrderEffectData` settings
  (`src/farmbench/engine/scheduler/work-orders.ts:233`); invariant checks effect
  keys in `src/farmbench/engine/state/invariants-foundation.ts:893-894`.
- Observation/alert: notice above; harvest report dockage.
- Ledger/NAV: dockage is priced into the lot value at mint
  (`harvestToInventory` `src/farmbench/engine/harvest.ts:908-911`) and flows to
  sale/NAV; no separate cash entry.
- Source symbols: `src/farmbench/engine/harvest.ts#combineLossFromSettings`,
  `src/farmbench/engine/machinery.ts#combineRotorLossPct`,
  `src/farmbench/engine/machinery.ts#crackedGrainDockPct`.

## Which helper does live settlement consume?

At **completion**, `combineLossFromSettings`
(`src/farmbench/engine/crop-completion-harvest.ts:833`) is the single authority:
it produces the rotor-loss quantity factor and cracked-grain dockage folded into
the minted lot, and stamps `combineLossApplied`. The Night pass's
`combineRotorLossPct`/`crackedGrainDockPct` path
(`src/farmbench/engine/machinery-system.ts:1510-1514`) is a fallback for
unstamped lots only, so the two do not double-count (V32-02 guard verified).

## Prior-audit lead V32-01 re-derivation

V32-01 ("combine settings unreachable at validation") is **not reproducible in
current source**: the provider schema admits every setting
(`field-work.ts:647-660`), `normalizeToolArgKeys` mirrors snake_case aliases
(`src/farmbench/tools/registry-types.ts:358-406`), and both order creation and
activation validate bounds. Recorded as documentation drift (finding L1), not a
live High.

Stage verdict: **fully functional** for concave/fan/speed/rotor/sieve tuning
(source-verified; no runtime probe).
