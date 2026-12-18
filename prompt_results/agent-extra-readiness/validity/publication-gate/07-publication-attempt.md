# Stage 7 - Publication attempt

Try to publish with a missing verifier through the public tool surface: is the
artifact actually withheld?

## What the docs promise

- `lat.md/validity.md#Publication and validity` (line 75):
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` "refuses to
  publish without them".
- `lat.md/cli-and-operations.md` (line 15): `validity`/`publish` call the
  publication gate with strict by default, accept `--board` and `--attempts`,
  and "`publish` is an explicit dry run that emits no artifact".
- `lat.md/glossary.md` (line 29): "A run becomes rankable only after the
  validity gates accept its failure attribution and evidence."
- `lat.md/validity-evidence.md#Errata and retention` (line 55):
  `scripts/release.ts#runReleaseWorkflow` ... "The workflow remains a dry run
  and publishes nothing" (`lat.md/scripts-and-tooling.md`, line 63).

## What the code does

- `src/farmbench/cli.ts#runCli` (275-314) routes `validity`/`publish` to
  `#evaluatePublicationGate`. On refusal it writes the reason to stderr, dumps
  the decision to stdout and returns `publishing ? 2 : 1` (287-292). On
  approval it prints the decision with `emitted: false` and
  `note: 'publication approved; no artifact emitted by this dry-run CLI'`
  (294-306).
- There is no publication tool in the agent tool registry. The agent inside a
  365-day run cannot invoke `evaluatePublicationGate`, cannot see a gate
  verdict, and cannot publish anything.
- The artifacts that are actually written and consumed are ungated:
  `src/farmbench/season/cli.ts#runSeasonCli` writes `report.json` through
  `#writeSeasonReport(reportPath, report, undefined, ...)` (315) and then
  writes `leaderboard.json` through `src/farmbench/runner/results.ts#writeLeaderboard`
  (318-319). `#writeSeasonReport` only enforces validity when a report is
  passed (`src/farmbench/season/reports.ts`, 633-639, 718-728), and
  `#writeLeaderboard` has no validity parameter (1504-1540).
- `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` (48-83) rebuilds
  the board, calls `#warnSmallBoard` (17-44) - a warning only - and writes it
  (67). It returns 0 even when it warns.
- `#exportLeaderboard` (`results.ts`, 1419-1435) also writes a board with no
  validity check.
- The release publish step is described in
  [03-verifier-wiring.md](03-verifier-wiring.md)
  and cannot approve.

## What works

- The refusal path is fail-closed: with a missing verifier the gate fails the
  corresponding gate, `allowed` is false, the CLI exits non-zero and prints
  the failing gate ids.
- The decision JSON contains the full report and verifier results, so an
  operator can diagnose a refusal.
- `#writeSeasonReport` genuinely throws on a non-publishable report when one
  is supplied (718-728), and rejects stored/release gate-set mismatches
  (640-654).

## What is broken or missing for an AI agent

### PG-01 (Critical) - The published artifact is written without any V1-V9 gate

The season report and leaderboard - the artifacts an operator, dashboard or
leaderboard reader consumes - are written unconditionally after a season. The
only code that can refuse them on validity is `#assertPublishableValidity`,
and no production caller passes a release report. The agent can therefore
"publish" a result by finishing a season, regardless of V1-V9. This is the
central finding of the audit: the gate is real, but it is not connected to
publication.

- Chain: `src/farmbench/season/cli.ts#runSeasonCli` (312-320) ->
  `src/farmbench/season/reports.ts#writeSeasonReport` (624-671) with
  `release === undefined`; `src/farmbench/season/cli.ts` -> `src/farmbench/runner/results.ts#writeLeaderboard`
  (1504-1540); `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard`
  (65-69).
- Fix: compute the release report at season close (the evidence is mostly
  available: archives, exploits, dominance, security, coverage, calibration,
  board counts) and pass it to `writeSeasonReport`; make `writeLeaderboard`
  take a `ValidityReleaseReport` and refuse a non-publishable or absent one on
  the publication path. The dry-run CLI can stay, but it should not be the only
  gated path.

### PG-20 (Low) - A publish refusal exits 2, which the docs reserve for bad arguments

`src/farmbench/cli.ts` returns `publishing ? 2 : 1` (line 292), while
`lat.md/cli-and-operations.md` (line 7) documents `1` for a benchmark or
validity failure and `2` for bad arguments or an unknown command. A refused
publication is a validity failure, so a wrapper that treats 2 as "fix the
command line" misreads it.

- Fix: return 1 for a refused publish, keeping 2 for parse errors.

### PG-17 (Medium) - Authority liveness is advisory-only and does not cover the validity helpers that have no caller

`src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` (329-378)
attaches `authorityLiveness` from `#authorityLivenessGate` (169-181), and
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` surfaces it
(115-116, 133-135) without consulting it in `allowed` (98-102). The registry
`src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES` (21-144) is a
hand-curated list of 15 helpers; `#assertAuthorityMapCoverage` (205-253) only
checks that it is non-empty and internally consistent. The unwired validity
helpers found in this audit - `collectPartialReferenceEvidence`,
`writeLeaderboardStrict`, `authorityLivenessSummary` - are not in it, so the
"unwired / advisory-no-caller" readout cannot flag them.

- Fix: derive the registry's candidate set from the public barrels and require
  every exported helper to have an entry; add the unwired helpers above.
