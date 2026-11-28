# Stage 7 — Release wiring

Verdict: partial; currently red. Evidence: source-verified + runtime-probed.

`scripts/release.ts#runReleaseWorkflow:122-198` executes `RELEASE_COMMANDS:94-119`; the validity step (`:101-112`) invokes `bun run validity:gates -- --self-check --baseline committed`. Because `runSelfCheck.pass` now includes `performance.pass` and `performanceParity.pass` (`validity-gates.ts:301-308,327`), a real budget/baseline breach does block this step and stops the workflow at `blockedBy: 'validity-gates'` (`release.ts:176-184`). This is the key change from the stale audit.

Current probe (`--self-check --baseline committed --pretty`): exit 1, `baselineGate.pass=false`, failure `cash_out:1 heuristic 15075711c <= baseline 17243161c`; `release.publishable=false` (V1–V5/V8 absent). So release cannot go green today, and a performance regression is masked by that pre-existing blocker (P14-F2).

Neither `performance` nor `calibrationAcceptanceGate` appears in `validityReleaseReport` or `evaluatePublicationGate` (P14-F1, P14-F4). A rule-change rerun gate now exists in `runReleaseWorkflow` via `evaluateRuleChangeRerun` (`release.ts:63-91,147-174`) but is orthogonal to performance.
