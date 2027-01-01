# Prompt: The species-chore steward farmer

Static audit report for `prompts/scenario-prompts/76-species-chore-steward-farmer.md`, re-derived from current source on 2026-12-29 and remediated/verified on 2026-12-31.

## Verdict (post-remediation, 2026-12-31)

**Fully functional (implemented and verified)** — every open finding SC-01..SC-13 is fixed at the root cause and covered by the focused regression suite `tests/unit/agent-readiness-v6-species-chore-steward-farmer.test.ts` (25 tests pass).

- **Technical support**: the species-chore seam is exposed, registered, reachable through the public dispatcher, enforces published intervals and phase/capacity gates, persists state, mints a graded/contaminated egg lot with balanced ledger postings and a lawful disposal cure, and its Night pass has live callers on both labour paths. All thirteen findings are implemented and verified; see the "Implementation status" section in [findings-and-fixes.md](findings-and-fixes.md) and the commands in [verification.md](verification.md).
- **Economic result**: the technical loop is verified, including the previously broken `mortality_pickup`, contaminated-lot disposal, opening-flock `collect_eggs`, warm-storage egg haircut and interval enforcement. No fixed-seed 365-day dispatcher economics run was executed; the source-arithmetic caveat from the original audit is preserved below as pre-remediation evidence.

> The focal tests verify engine and tool-handler behaviour directly. A full 365-day fixed-seed economic run was not executed in this pass.

## Remediation summary

| Stage | Pre-remediation | Post-remediation | Evidence |
|---|---|---|---|
| 1 Orientation | Partially functional (SC-01, SC-09) | Functional | `SC-09`, `SC-10`, `SC-11`, `SC-13` tests |
| 2 Registration | Functional | Functional | `species-husbandry.test.ts` |
| 3 Chore execution | Partially functional (SC-01, SC-03, SC-04) | Functional | `SC-01`, `SC-03`, `SC-04`, `SC-07` tests |
| 4 State effects | Partially functional (SC-02, SC-06, SC-08) | Functional | `SC-02`, `SC-06`, `SC-08`, `SC-12` tests |
| 5 Alerts and Night | Partially functional (SC-03, SC-10) | Functional | `SC-03`, `SC-08`, `SC-10` tests |
| 6 Predation interplay | Partially functional (SC-05) | Functional | `SC-05` tests |
| 7 Profit and repeatability | Not verifiable (no runtime probe) | Technical loop verified; economics still not probed | not one of SC-01..SC-13 |

## Pre-remediation snapshot (2026-12-29 audit)

> Preserved original audit verdict and evidence below. Superseded by the post-remediation verdict above.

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
- **runtime-probed** — none during the 2026-12-29 audit. The 2026-12-31 remediation ran focused `bun test` regressions (recorded in [verification.md](verification.md)).
- **historical** — the prior dated report and the post-remediation notes; used as leads only, then re-checked in source.

## Rotate-and-fix summary (pre-remediation 2026-12-29)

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
- **Egg-haircut item** — was still open at the 2026-12-29 audit (`collect_eggs` minted lots carried no `holdingTempC`); fixed on 2026-12-31 (SC-08) by stamping `holdingTempC: FLOOR_EGG_COOP_TEMP_C` on both chore and manual egg lots.

## Method

- Evidence for every claim is `source-verified` (read in `src/` this pass), `historical` (prior report/notes, treated as leads), or "not probed".
- No source, test, catalog, configuration or `lat.md/` file was modified by this audit. `prior/` and `probes/` were left untouched.
- The prior stub report in this folder was replaced; it had only checked symbol-anchor presence and did not audit the loop.
