# Stage 3 — Annual care

**Current state: works.**

`prune_perennial_block` and `thin_perennial_fruit` enforce published windows (`thinStartDay`/`thinEndDay` in `PERENNIAL_PROFILES`), once-per-year guards, cash checks and exact-window rejections (`src/farmbench/engine/perennial-blocks.ts:139-142,231-243,276-289`). `careWindowData` returns `expectedWindow`/`windowOpen`/`nextOpenDay` and `perennialBlockAlerts` adds escalating lateness severity with an `enablingTool`; the `×0.85` unpruned factor reaches the harvested lot via `perennialBlockFactor` (`:592+`). Care on a blockless field returns `NO_PERENNIAL_BLOCK` (S-07 FIXED). Source-verified, runtime not re-probed.
