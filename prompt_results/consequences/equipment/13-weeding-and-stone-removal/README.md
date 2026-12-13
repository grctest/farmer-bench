# Consequence audit - weeding and stone removal

Scope: `stone_picker`, `mechanical_weeder`, `row_hoe`. Crop quality, pests,
tillage, storage and markets are coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (`realism_v1` where zone/grid weed spread matters) |
| Opening scenario | standard diversified farm (field `F-001`) |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 for multi-season seedbank claims |
| Runtime | **not re-probed** |

## Overall verdict: Partially functional

Technical support: **Partially functional**. Whole-field weed and stone-pick
completion price tool decisions, timing injury, resistance and wet/frozen
compaction; stone load exists on auction-acquired fields; the seedbank
persists at Night. Remaining: species-level seed return is helper-only (F1),
zoned commits bypass the weed/stone consequences (F2), and none of the three
implements has a calibration routine (F3).

Economic result: **Partially functional**. Treatment charges, repairs and dockage
settle from persisted state, but the zoned path understates pass cost and the
calibration upkeep is inert. No run was executed.

## Evidence classes

source-verified (findings), committed-artifact (catalog rows), historical (prior
13 run as a lead), runtime-probed (none).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

## Caveats

No tests, lint, typecheck, `lat check`, full checks or providers. The named
implementation-map docs `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent from this tree.
