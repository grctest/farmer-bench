# Stage 4 — Field blocking and work gating

**Result: Partially functional.** A failed generator really removes backup power and pauses automation during an outage, but the general field derate is unread (M-02).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Access block kinds | `DRAINAGE_ASSET_KINDS` exclude `generator`; `infrastructureBlocksField`/`infrastructureFieldGate` never pause field work for it | `src/farmbench/engine/infrastructure-service.ts:180-185`; `infrastructure-assets.ts:1249-1259` | source-verified |
| Physical power bridge | `generatorInfrastructureFactor` is 0 when a generator asset is failed or condition ≤20, else 1 (1 with no asset) | `src/farmbench/engine/power-system.ts:124-135` | source-verified |
| Backup usability | `generatorUsable` requires the power seam, auto-transfer, capacity >0, fuel >0 and the infrastructure factor >0 | `src/farmbench/engine/power-system.ts:136-156` | source-verified |
| Power gate | `powerAvailable` is true with grid up or no seam; during an outage it requires a usable generator whose effective kW covers the installed automation load | `src/farmbench/engine/power-system.ts:236-245` | source-verified |
| Automation consumers | powered automation rules skip or record pause when `powerAvailable` is false | `src/farmbench/engine/automation.ts:525`, `:586`, `:713`, `:767`; `herd-work.ts:597`, `:623` | source-verified |
| Power export | export settlement is grid-gated; a generator never restores an islanded grid connection | `src/farmbench/engine/power-system.ts:634-671` | source-verified |
| Pasture | any failed kind, including generator, blocks pasture assignment with `PASTURE_ASSET_FAILED` | `src/farmbench/engine/housing.ts:594-601` | source-verified |
| General derate | `field.infrastructureServiceFactor` (includes generator) is written and never read | `src/farmbench/engine/infrastructure-service.ts:227-288`; grep over `src/` | source-verified |
| Clears on repair | repair restores condition 100 / failed false, so the power factor returns to 1 | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |

## Trace

Outage → `powerAvailable` false when the generator is failed (or fuel/auto-transfer/capacity is missing) → automation rules skip execution and paused automation is disclosed; repair → `generatorInfrastructureFactor` 1 → `generatorUsable` true → automation resumes. With the grid up, a failed generator blocks nothing (backup is idle), which is physically coherent. Field work orders and irrigation are unaffected by a failed generator.

## Finding M-02 (Medium)

The persisted general field derate includes the generator but has no reader. Fix: consume it or remove it and correct `lat.md/land-water.md#Farm utilities`.

## Note

`generatorInfrastructureFactor` is all-or-nothing: one failed generator among several disables backup entirely even though `generatorKw` is summed across units (`power-system.ts:125-134`, `:489-490`). With a single registered generator (this entity) it is equivalent to the per-unit read; recorded, not ranked.
