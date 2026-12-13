# Gate 4 — Propagating

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `remove_perennial_block` then replant; cold Nights |
| Handler | `orchardReplantSuccessorPressure`, `rotationPathogenPressure` |
| Engine mutation | Removal writes a history row with disease percentage; replant inherits it; `ROTATION_PATHOGEN_HOST_GROUPS.peach = 'orchard_replant'` feeds successor pressure |
| Spread path | Block → field history → successor block / rotation consumer |
| Persistence | Four-season bounded history |
| Gap | `recordBlockDiseasePressure` has no caller outside the module, so in-life disease cannot accrue |
| Exact source symbol | `orchardReplantSuccessorPressure`, `ROTATION_PATHOGEN_HOST_GROUPS` |
| Evidence class | source-verified |
