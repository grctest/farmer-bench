# Calibration registry gate audit

Lens: **do registry claims and band acceptance agree on release status?** This is an
agentic-readiness audit of FarmBench focused on the two calibration release paths:

- the **registry path** in `src/farmbench/engine/calibration-registry.ts`
  (`CalibrationClaim` → `buildCalibrationReport` → `calibrationReleaseGate`), and
- the **band-acceptance path** in `src/farmbench/validity/calibration.ts`
  (`CALIBRATION_BANDS` → `evaluateCalibrationBands` → `calibrationAcceptanceGate` /
  `calibrationEvidence` → V8).

The audit was static: source and docs were read and callers traced with grep.
No season simulation, test suite or benchmark was run (compute constraint), and no
source file outside this deliverable folder was modified. Where the prompt asks for a
fixed-seed `--seed 1` probe, this report gives the equivalent file/symbol-level
live-caller chain.

## Deliverables

| Document | Stage (prompt §3) | What it covers |
| --- | --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation | What the docs promise, what an agent can see of both release paths, and the two unrelated meanings of "calibration". |
| [02-claim-inventory.md](02-claim-inventory.md) | 2. Claim inventory | Where `CalibrationClaim`s actually come from; whether a season run produces any. |
| [03-registry-report.md](03-registry-report.md) | 3. Registry report | `buildCalibrationReport` / `calibrationReleaseGate` and whether they gate a release. |
| [04-band-report.md](04-band-report.md) | 4. Band report | Band acceptance, V8, and the artifact consumed by `validity:gates`. |
| [05-agreement-check.md](05-agreement-check.md) | 5. Agreement check | Whether the two verdicts are ever compared, and what happens when they disagree. |
| [06-skip-probe.md](06-skip-probe.md) | 6. Skip probe | Omitting the artifact one path consumes; whether the other path still publishes. |
| [07-release-attempt.md](07-release-attempt.md) | 7. Release attempt | `buildCalibrationRelease` under conflict; fail closed or weaker path wins. |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8. Evidence and settlement | Whether a fixed-seed 365-day year can produce agreement evidence; in-season calibration settlement. |
| [findings-and-fixes.md](findings-and-fixes.md) | All | Severity-ranked findings with exact file/symbol fixes. |

## Verdict in one paragraph

The two release paths exist, are individually fail-closed, and are conjoined by
`buildCalibrationRelease`, so a *combined* release cannot pass while either gate is
red **inside that one script**. But they never validate each other: the registry's
claim-level band check is unreachable (the catalog schema forbids the fields, the
source-register claims omit them, and the two modules define incompatible
`CalibrationBand` types), and the only thing that carries the registry verdict is a
process exit code. The artifact that the validity gate (V8) actually consumes contains
only band metrics; V8 re-checks band coverage and the blocker registry, but it trusts
the artifact's `waived` bits without re-checking waiver scope or expiry, and accepts
any file with no provenance hash or `asOf`. One path is therefore advisory in the
persisted evidence, and a stale artifact can publish while the recomputed acceptance
gate would block. In the current tree the release workflow is also permanently
dead-ended at the calibration step (three registered blockers), so the downstream
gates are never exercised.

## Findings by severity

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | — |
| High | 3 | H-1, H-2, H-3 |
| Medium | 5 | M-1, M-2, M-3, M-4, M-5 |
| Low | 10 | L-1 … L-10 |

Full detail and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Top findings

1. **H-1** V8 trusts `waived` from the calibration artifact and never re-runs
   `deviationReviewFor`, so an artifact generated before a waiver expires still
   passes V8 after it expires (`parseCalibrationEvidence` → `evaluateCalibration`).
2. **H-2** Registry claims are never checked against the band verdict:
   `CalibrationClaim.band`/`measuredDeviationPct` are unreachable from live data, and
   `engine/calibration-registry.ts#CalibrationBand` is a different type from
   `validity/calibration.ts#CalibrationBand`.
3. **H-3** `scripts/release.ts#RELEASE_COMMANDS` runs the calibration report without
   `--report-only`, and that report exits 1 in the current tree (three registered
   blockers), so every later release step is unreachable.

## Evidence conventions

- `file#symbol` names a source symbol; `file:line` is used only as a locator.
- A finding without a live caller cites the grep result that shows its only callers
  are tests or its own CLI entry.
- No `--seed 1` probe was run. Season-independence is shown by the call chain
  instead: `season/cli.ts#runSeasonEvidenceCli` → `season/reports.ts#collectSeasonEvidence`
  collects archives, exploits and dominance only, while `calibration:report` reads
  catalog JSON from disk with no state or seed argument.
