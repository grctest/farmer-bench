# Consequence audit — weeding and stone removal

## Scope

Implements `stone_picker`, `mechanical_weeder` and `row_hoe` (catalog equipment ids; purchased units get generated `machineId`s). Crop quality, pests, tillage, storage and markets are coupling paths only. Follows the omission from persisted field stone load and weed seedbank through implement damage, crop injury, compaction, multi-season pressure, buyer/field value, repair, ledger and NAV.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` (`scenario.ts:713` seeds `stoneLoad` via `initialStoneLoadForTexture`) |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for multi-season seedbank; `realism_v1` where zone/grid spread matters) |

## Evidence classes

- **source-verified** — read in `src/farmbench` during this audit.
- **committed-artifact** — `lat.md/`, catalog or root docs.
- **runtime-probed** — none; runtime not re-probed.
- **historical** — no prior `prompt_results/` for this prompt existed.

## Verdict

- **Overall: Partially functional.**
- **Technical: Partially functional.** Stone load is a real persisted field scalar (bounded 0..3 by `invariants-foundation.ts:60-64`), stone picking is settled in both the zone path (`scheduler/zone-commit.ts:154`) and the completion path (`crop-operations.ts:1922`), and weed passes settle the scalar seedbank and resistance stamps. Gaps: `stone_pick` has no wet/frozen/compaction gate (unlike `mulch`), and the species-level seed-return model (`weedSeedBankEntryAfterControl`) has no live caller.
- **Economic: Partially functional.** Stone bruise dockage reaches harvest settlement (`crop-completion-harvest.ts:692-708`) and stone strikes post repair plus condition loss (`:267-317`), so stone damage is valued. Weed seedbank persists as one scalar only; the blocking-species weighting never reaches state.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (no material change; the two NEW findings add coverage but do not move the overall class).

Counts: confirmed 3 (F13-1, F13-2, F13-4), corrected 1 (F13-3), invalidated 0, new 2 (NEW-01 acquired fields never get a stone load; NEW-02 zoned commits bypass weed/stone consequences). Runtime not re-probed.

## Caveats

- No probe was run; multi-season seedbank compounding is source-derived.
- The audit brief `/tmp/opencode/audit-brief.md` was absent; this follows the prompt's own contract.
- The three implements are not in `starting_fleet`, so acquisition and a compatible tractor are prerequisites; this audit did not trace purchase pricing beyond the catalog.
