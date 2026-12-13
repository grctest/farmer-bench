# Gate 4 — Propagating

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `remove_perennial_block` then replant; cold Nights |
| Handler | `orchardReplantSuccessorPressure`, `rotationPathogenPressure` (`src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/engine/crop-quality.ts`) |
| Engine mutation | Removal writes a bounded history row with disease percentage; a replant inherits it; `ROTATION_PATHOGEN_HOST_GROUPS.grape = 'orchard_replant'` is read by successor pressure |
| Spread path | Block → field history → successor block or any rotation-pressure consumer |
| Persistence | Four-season bounded history |
| Gap | `recordBlockDiseasePressure` has no caller outside the module, so disease cannot accrue during the block's life |
| Exact source symbol | `orchardReplantSuccessorPressure`, `ROTATION_PATHOGEN_HOST_GROUPS` |
| Evidence class | source-verified |
