# Consequence audit — farm structures, fuel and energy

## Scope

Fixed farm assets: the six `scenario.ts#STRUCTURES` entries (`barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`), the `PROTECTED_STRUCTURES` kinds (`greenhouse`, `high_tunnel`, `nursery`, `cold_frame`), and the energy/power seams (solar/wind/digester/generator, `powerAvailable`). Crops, livestock, finance and weather are coupling paths.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` (`scenario.ts:119` `STRUCTURES`) |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for year-boundary; `realism_v1` only where extra seams matter) |

## Evidence classes

- **source-verified** — read in `src/farmbench` during this audit.
- **committed-artifact** — `lat.md/`, catalog or root docs.
- **runtime-probed** — none; runtime was not re-probed.
- **historical** — no prior `prompt_results/` for this prompt existed.

## Verdict

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

- **Overall: Partially functional.**
- **Technical: Partially functional.** Storm/flood damage, structure repair, fuel-tank leak, power outage, fuel quality gate and stored-grain spoilage are real and wired. The gap is that protected-cultivation *benefit* (yield multiplier, frost buffer) does not read the condition of the structure that provides it, so storm damage to a greenhouse writes down NAV without reducing the benefit it still grants (F12-1). Nightly protected-structure energy is also skipped rather than accrued when cash is short (F12-2).
- **Economic: Partially functional.** Structure resale correctly scales by condition (`structureResaleValueAtCondition` → `auctionSettlement`) and ignores caller prices (`IGNORED_STRUCTURE_PRICE_ARGS`), but the greenhouse benefit-vs-condition split lets a damaged asset keep earning its full multiplier (F12-1).

## Enhancement pass

Enhancement pass (source re-verification, runtime not re-probed): 4 confirmed, 1 corrected, 0 invalidated, 1 new. F12-1..F12-5 were re-derived at current lines (F12-5's repair-scaling citation corrected to `machinery-repair.ts:533-541`). F12-1's fix was improved because `field.protectedStructure` carries no structure id. The new finding NEW-01 (Medium) records that `build_protected_structure` does not enforce `MAX_PROTECTED_STRUCTURES`, so the 21st paid build is accepted and then the invariant throws (`protected-cultivation.ts:59,210-289`; `invariants-extra.ts:180-183`). Details in `findings-and-fixes.md` and `verification.md`.

## Caveats

- No probe was run; runtime outcomes (storm severity per seed, outage durations) are source-derived expectations.
- The audit brief `/tmp/opencode/audit-brief.md` was absent; this follows the prompt's own contract.
- Energy-asset generation (solar/wind/digester) was read through the power seam and `lat.md`; per-technology settlement is only partially traced here and is marked as such in `verification.md`.
