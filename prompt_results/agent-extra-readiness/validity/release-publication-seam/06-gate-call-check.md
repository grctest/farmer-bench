# Stage 6 — Gate call check

Does the report or release path actually call `validityReleaseReport`, or bypass it?

**Caller map [S].** `src/farmbench/validity/gates.ts#validityReleaseReport:250-259` live callers: `evidence.ts:85,94`, `publish-gate.ts:47`, `scripts/validity-gates.ts:117,213,373`, plus tests. **No caller in `src/farmbench/season/reports.ts` or `src/farmbench/season/cli.ts`.** The report path therefore bypasses the gate entirely, confirming the suspected dead/advisory seam.

**What works [S/R].** The release CLI path *does* call it: `scripts/validity-gates.ts#runSelfCheck:213` and `#runCollection:373` build a `release` report and split it into `results`/`missing`; `scripts/release.ts#RELEASE_COMMANDS:37-48` invokes that script. `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:26-65` is the strict publication decision and `src/farmbench/cli.ts:214-225` returns exit 2 on refusal.

**What is broken [R].** The release CLI call cannot succeed: `--self-check` lacks V1–V5/V8 evidence and `--baseline committed` is stale. So the only gate-aware path is permanently blocked, while the report-writing path is ungated. There is no path that both evaluates gates and writes a report.

**Fix.** Make `writeSeasonReport` consume `evaluatePublicationGate`'s decision, and make the release workflow invoke `validity publish --evidence … --board …` after `--collect` succeeds.
