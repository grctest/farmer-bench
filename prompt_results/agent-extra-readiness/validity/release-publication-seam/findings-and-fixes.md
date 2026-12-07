# Findings and fixes - release-publication-seam

Ranked by severity. Source-verified; no runtime probe executed.

---

## RPS-01 - High - Season reports are written without any V1-V9 gate

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/season/reports.ts#writeSeasonReport`; `src/farmbench/season/cli.ts`
- **Why:** `writeSeasonReport` gates only when `release ?? report.validity` is defined
  (`reports.ts:321-330`). The season CLI builds the report without a `validity` option
  (`season/cli.ts:245-250`) and calls `writeSeasonReport(reportPath, report)` with no release
  argument (`:275`). Therefore `report.json` for a completed season is written with no V1-V9
  evaluation; the only check is catalog-provenance equality (`reports.ts:331`).
- **Exact fix:** make the validity argument mandatory for a report that can be published:
  `writeSeasonReport(path, report, release)` should throw when neither `release` nor
  `report.validity` is present, and the season CLI should build it via `validity:gates
  --collect` (or `evaluatePublicationGate`) before writing. Add an explicit
  `{ draft: true }` option for non-publishable artifacts instead of silently skipping.
- **Positive regression:** a season with a fully passing collected report writes `report.json`.
- **Negative regression:** calling `writeSeasonReport` with no validity throws; a failing V1-V9
  report throws and names the failed gate ids.

---

## RPS-02 - Medium - A caller-supplied release can override a failing stored validity report

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/season/reports.ts#writeSeasonReport`
- **Why:** `const validity = release ?? report.validity` (`reports.ts:321`). If the report was
  built with a non-publishable `validity` but the caller passes a passing `release`, the
  failing report is ignored and the artifact is written with the passing one (`:336-339`).
- **Exact fix:** require both to be absent-or-passing:
  `if (report.validity !== undefined && !report.validity.publishable) throw ...` before
  considering `release`; if both are present they must match (`publishable` equal and same
  gate ids) or throw.
- **Positive regression:** matching passing release and report write normally.
- **Negative regression:** report with failing V6 plus a passing override still throws.

---

## RPS-03 - Medium - Season-collected evidence is never wired into the report

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/season/reports.ts#collectSeasonEvidence`
- **Why:** the function collects archive, exploit and dominance evidence (four seeds by
  default, `reports.ts:299-312`) but has no production caller - only
  `tests/unit/season/orchestration-report.test.ts:155`. `buildSeasonReport` never receives its
  result, so the season report cannot carry V-status or dominance counts.
- **Exact fix:** call `collectSeasonEvidence` from the season CLI after orchestration and pass
  its result into `buildSeasonReport` (extend `SeasonReportOptions` to accept the assembled
  `ValidityReleaseReport`). Alternatively delete the helper if the release workflow's
  `validity:gates --collect` is the single intended path - but then remove the misleading
  season-level API.
- **Positive regression:** a season run's report contains the dominance seed count and
  exploit totals.
- **Negative regression:** a season where dominance has fewer than four seeds fails V7 and
  the report is not written.

---

## RPS-04 - Low - Publish command approves without emitting an artifact

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/cli.ts` (publish branch)
- **Why:** on approval the CLI prints `emitted: false` and a note that no artifact is emitted
  (`cli.ts:287-299`). "Publication" is therefore a decision only; the release artifact is
  written by `writeReleaseJson` in `scripts/release.ts:452-523`.
- **Exact fix:** either rename the command to `validity approve`/`publish --check` to match
  behaviour, or emit the sealed release artifact from the CLI when `--out` is supplied.
- **Positive regression:** approved publish with `--out` writes a release artifact.
- **Negative regression:** refused publish emits nothing and exits 2.

---

## RPS-05 - Low - Stale prompt reference: dominanceSeeds default is 4, not 2

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/season/reports.ts#collectSeasonEvidence`; `src/farmbench/validity/gates.ts#evaluateDominance`
- **Why:** the audit prompt states "default dominanceSeeds=2 while V7 requires at least 4".
  The current code defaults to 4 (`reports.ts:299`, `exploits.ts:1033`) and V7 requires
  `seeds >= 4 && strategies >= 4` (`gates.ts:893-897`). No thin-dominance defect exists on
  the default path. Recorded because the prompt's cited premise is stale.
- **Exact fix:** none required in code; update the audit premise. If the intent is that the
  release can never accept fewer than four seeds, add an explicit assertion in
  `runReleaseWorkflow` on the collected `v7.seeds`.
- **Positive regression:** default four-seed collection passes V7.
- **Negative regression:** `collectDominanceEvidence(2)` produces V7 failure.
