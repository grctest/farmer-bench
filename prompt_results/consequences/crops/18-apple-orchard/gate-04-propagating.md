# Gate 4 — Propagating

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `remove_perennial_block` then `establish_perennial_block`; frost Nights |
| Handler | `orchardReplantSuccessorPressure`, `recordBlockDiseasePressure`, `rotationPathogenPressure` (`src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/engine/crop-quality.ts`) |
| Engine mutation | Removal writes a bounded history row with `diseasePressurePct`; a replant on that field inherits `diseasePressurePct` (1..100) and `lastDiseaseYearIndex`; `rotationPathogenPressure` reads the `orchard_replant` host group for apple/peach/cherry/grape/strawberry successors |
| Spread path | Block → field history → successor block (and any `rotationPathogenPressure` consumer) |
| Persistence | History row is bounded to four entries and survives the year |
| Gap | `recordBlockDiseasePressure` has no caller outside `perennial-blocks.ts`; disease is only stamped at establishment from a prior removal, never acquired during the block's life |
| Exact source symbol | `orchardReplantSuccessorPressure`, `ROTATION_PATHOGEN_HOST_GROUPS` |
| Evidence class | source-verified |

Replant pressure propagates correctly; in-life disease propagation is dormant.
