# Stage 5 — Health and shearing (v4)

**Works.** Vaccination gates a real outcome through a cold-chain roll (`src/farmbench/tools/registry/animal-care.ts:256-281`, F13 FIXED). `manage_herd_work` supports `schedule`/`weigh`/`drench`, and `runDrenchDecision` returns withdrawal ticks and residue-tested products (`src/farmbench/engine/herd-work.ts:270-299`). Both shearing paths share `woolLastShearYearIndex` (`src/farmbench/engine/animal-enterprises.ts:154`, `animal-care.ts:286-306`), so one clip cannot be double-credited (F4 FIXED).

**Residuals.** Two wool-yield constants persist (`WOOL_KG_PER_HEAD = 3.5` at `animal-enterprises.ts:21` vs `WOOL_LB_PER_SHEEP_SHEARING = 8` at `src/farmbench/engine/livestock-husbandry.ts:1253`), and `cull_livestock` skips the arrival-standstill gate applied by the other sell paths. The vaccine roll uses hard-coded seed `'farmbench'`. Source-verified, runtime not re-probed.

**Fix.** Unify wool yield via `takeWoolClip`; route cull sales through the standstill gate; pass the dispatcher seed into the roll.
