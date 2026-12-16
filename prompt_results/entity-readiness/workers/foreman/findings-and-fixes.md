# Findings and fixes - foreman

## F-FOR-A1 - Critical-review override is unreachable at default values (High)

- Evidence: override requires `taskReviewScore >= FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (0.9) at `src/farmbench/engine/delegation.ts:330-345,41`; `taskReviewScore` is `min(delegationQuality, performanceScore(seam))` (`src/farmbench/engine/worker-performance.ts:86-100`); defaults are 0.85 performance (`:27`, `:53-55`) and 0.5 delegation quality (`:29`, `:66`). A freshly promoted foreman can therefore never auto-verify critical work, and even a perfect hand caps at 0.85 until performance is coached above 0.9.
- Fix: derive the floor from the published performance band (or clamp the floor to `min(DEFAULT_PERFORMANCE_SCORE, configured threshold)`) and document it; alternatively expose the floor in `set_autonomy_policy`.
- Positive regression: foreman with `autoVerify` and threshold 0.8, hand performance 0.85, clean review history - critical failed task is overridden at Night.
- Negative regression: same setup with threshold 0.95 - task stays failed and the notice names the floor.

## F-FOR-A2 - Allowlist and blocklist are different vocabularies enforced on different paths (Medium)

- Evidence: the chore allowlist (`FOREMAN_TASK_ALLOWLIST`, `delegation.ts:660-670`) gates only chore re-delegation, while the work-order blocklist (`FOREMAN_BLOCKED_OPERATIONS`, `:678`) gates scheduler binding; a foreman can be assigned a non-blocked work order outside the chore allowlist, so "allowed oversight tasks" is broader than the published allowlist.
- Fix: publish one table mapping chore kinds to work-order operations, or state in the observation that the allowlist applies to chores only.
- Positive regression: `get_delegation_status` distinguishes chore allowlist from work-order blocklist.
- Negative regression: spray/harvest still refuse on both paths.

## F-FOR-A3 - Injury roll is private to the labour Night pass (Low)

- Evidence: `rollInjury` is a non-exported function (`src/farmbench/engine/labor-system.ts:245`); only the Night pass can injure the foreman, and no tool surfaces the seeded injury probability.
- Fix: export the hazard readout through the labour status payload.
- Positive regression: status shows injury risk for a fatigued foreman.
- Negative regression: no caller-supplied injury can be injected.

## F-FOR-A4 - Prompt cites a stale Night-helper location (Low)

- Evidence: `rollInjury`/`rollWorkerIllness`/`runNightDomainPasses` are private functions in `src/farmbench/engine/labor-system.ts:245,316,520`, not exported symbols; the prompt's citation resolves to real code but cannot be imported.
- Fix: update the prompt/lat citation to name the private functions and their caller `createLaborSystem`.
- Positive regression: citation check passes against the current tree.
- Negative regression: n/a (documentation only).
