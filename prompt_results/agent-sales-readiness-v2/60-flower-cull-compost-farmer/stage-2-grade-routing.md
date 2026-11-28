# Stage 2: Grade routing — The flower-cull-compost farmer

**Stage verdict: works.** A cull grade is stamped from lot state and cannot be relabelled as a sound bunch by a caller at sale time.

## Intent from the design docs
`lat.md/crops.md#Crops and soil#Yield and harvest` is the grade authority; `lat.md/flowers.md#Ornamental flower enterprise#Quality, storage, and postharvest` describes vase-life grading.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/flower-quality.ts#gradeFlowerLot` (`:53-65`) derives grade from vase life; `src/farmbench/engine/direct-channels.ts#CULL_GRADE` and `#channelAcceptsGrade` treat cull as a disposal-only grade.
- **runtime-probed:** a `cut_flowers` lot with persisted `grade:"cull"` sent to `sell_direct` reports `grade:"cull"` in the rejection; adding caller `grade:"cull"`/`gradeId:"cull"` to a sound lot is rejected `VALIDATION_ERROR` by the closed schema.
- **source-verified:** `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade:104-132` reads the lot, never a caller alias.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59.ts`
- Seed: `1`
- Observed ledger delta: cash 0; grade from state, no caller relabel
- Source symbols inspected: `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/direct-channels.ts#CULL_GRADE`, `#channelAcceptsGrade`, `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
