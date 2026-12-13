# Release-publication-seam farmer - audit index

Lens: a season report cannot be published without V1-V9 and with thin dominance evidence.

## Overall verdict

**Fail.** The release workflow and the `publish` command do call `validityReleaseReport`, but the season-report write path does not: `runSeasonCli` builds a report with no `validity` and calls `writeSeasonReport(..., undefined, ...)`, and `writeSeasonReport` only refuses a non-publishable validity when one is supplied. Separately, V7 dominance passes on declared numbers only - `evaluateDominance` has no production verifier, unlike V1/V3/V6/V9/V13.

## Technical result

- 2 High, 1 Medium, 1 Low, 1 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit under the batch rules; no season, dispatcher or model call was executed.

## Economic result

Not applicable: the lens is publication gating, not farm profitability. The relevant operational point is that an agent's 365-day report is written and its leaderboard persisted regardless of V1-V9 status, so no economic result is withheld by the gate at that seam.

## Documents

- `stage-1-orientation.md`, `stage-2-command-exposure.md`, `stage-3-report-build.md`, `stage-4-evidence-collection.md`, `stage-5-report-write.md`, `stage-6-gate-call-check.md`, `stage-7-dominance-seed-probe.md`, `stage-8-evidence-settlement.md`.
- `findings-and-fixes.md` - severity-ranked findings.

## Design docs cited

`lat.md/season-workflows.md#Reports`; `lat.md/scripts-and-tooling.md#Calibration and release`; `lat.md/validity.md#Publication gates`; root `README.md`.

## Source anchors

`scripts/release.ts`, `scripts/validity-gates.ts`, `src/farmbench/season/reports.ts`, `src/farmbench/season/cli.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/evidence.ts`, `src/farmbench/validity/exploits.ts`, `src/farmbench/validity/publish-gate.ts`, `src/farmbench/cli.ts`.
