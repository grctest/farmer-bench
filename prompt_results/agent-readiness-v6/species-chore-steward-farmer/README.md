# Prompt: The species-chore steward farmer

Static audit report for `prompts/scenario-prompts/76-species-chore-steward-farmer.md`. Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** — source-verified, runtime not re-probed.

- **Technical support**: the species-chore seam is exposed, registered, reachable through the public dispatcher, persists state, and its Night pass has live callers on both the hired-crew and owner-only labour paths. Several advertised capabilities are broken or half-wired: `mortality_pickup` is a paid no-op, the chore-minted contaminated egg lot has no lawful cure, run intervals are advisory, and chore execution bypasses the direct-chore capacity gate.
- **Economic result**: not established. No fixed-seed 365-day run or public-dispatcher probe was executed in this pass; no profitability claim is made. Source arithmetic shows the layer-egg chore loop is only marginally positive at catalogue prices and cannot be evaluated without a runtime probe.

> A source-only audit can establish a defect or an impossibility. It does not establish that any dispatcher path succeeds at runtime.

## Fixed seed and run context recorded for this audit

| Item | Value |
|---|---|
| Seed | `farmbench` (opening-scenario seed, `engine/scenario.ts:295`); probe seed `1` planned, **not executed** (no operator authorisation) |
| Ruleset | `realism_v1` (`engine/run-config.ts:236`) |
| Opening scenario | canonical starting farm, `buildStartingState()` (`engine/scenario.ts:522`) |
| Opening livestock | `H-001` layer herd, 60 head, `daysSinceBirth: 126`, **no `poultryCycle`** (`engine/scenario.ts:205-219`) |
| Opening domain | `livestock` active |
| Horizon | 365 days, four phase ticks per day (Morning/Afternoon/Evening/Night) |
| Livestock detail | `individual` (`engine/run-config.ts:238`) |

## Evidence classes used

- **source-verified** — read from the current `src/` tree in this pass.
- **committed-artifact** — none used for current status; no committed lens or reference artifact covers species chores.
- **runtime-probed** — none. No `bun test`, check chain, model provider or dispatcher probe was run.
- **historical** — the prior dated report and the post-remediation notes; used as leads only, then re-checked in source.

## Rotate-and-fix summary

| Stage | Verdict | Evidence class | Blocker |
|---|---|---|---|
| 1 Orientation | Partially functional | source-verified | SC-01, SC-09 |
| 2 Registration | Functional (source) | source-verified | none blocking |
| 3 Chore execution | Partially functional | source-verified | SC-01, SC-03, SC-04 |
| 4 State effects | Partially functional | source-verified | SC-02, SC-06, SC-08 |
| 5 Alerts and Night | Partially functional | source-verified | SC-03, SC-10 |
| 6 Predation interplay | Partially functional | source-verified | SC-05 |
| 7 Profit and repeatability | Not verifiable | source-verified (source only) | no runtime probe; SC-06 |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-registration.md](stage-02-registration.md)
- [stage-03-chore-execution.md](stage-03-chore-execution.md)
- [stage-04-state-effects.md](stage-04-state-effects.md)
- [stage-05-alerts-and-night.md](stage-05-alerts-and-night.md)
- [stage-06-predation-interplay.md](stage-06-predation-interplay.md)
- [stage-07-profit-and-repeatability.md](stage-07-profit-and-repeatability.md)

## Resolved-since-audit re-check

Re-checked against current source and **not** re-reported as open:

- **Guardian walk writes no `guardian_dog` control** — confirmed. `performSpeciesChore` only stamps `speciesDetail.lastGuardianWalk*` and (when a predation seam exists) `predation.guardianWalk*` (`species-husbandry.ts:465-491`); `predationRisk` ignores legacy `guardian_dog` controls (`predation.ts:403-406`) and reads `assignedGuardianReduction` at `:416-423`.
- **`advanceSpeciesChoresNight` has a live caller** — confirmed. `labor-system.ts:580` calls it inside `runNightDomainPasses`; that helper is called on the owner-only branch (`labor-system.ts:658-671`) and the hired-crew branch (`:1210-1218`).
- **Egg-haircut item is still open** — confirmed. `collect_eggs` minted lots carry no `holdingTempC`, so the warm-storage branch in `advanceSpeciesChoresNight` is unreachable (SC-08).

## Method

- Evidence for every claim is `source-verified` (read in `src/` this pass), `historical` (prior report/notes, treated as leads), or "not probed".
- No source, test, catalog, configuration or `lat.md/` file was modified by this audit. `prior/` and `probes/` were left untouched.
- The prior stub report in this folder was replaced; it had only checked symbol-anchor presence and did not audit the loop.
