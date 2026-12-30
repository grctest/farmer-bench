# 08 — Evidence and settlement

Does an incomplete bundle produce an observable publication block, or is it advisory?

## Observed blocking behaviour (`runtime-probed`)

| Path | Incomplete bundle result |
|---|---|
| `farmbench publish --evidence <collected>` | exit `1`, stderr `publish refused: gates failed: ...`, JSON `allowed:false`, `evidenceComplete:false` |
| `bun scripts/validity-gates.ts --collect` | exit `1`, JSON `publishable:false`, `report.publishable:false` |
| `runReleaseWorkflow` | stops at the `validity-gates` step (`blockedBy`) and would also flag `release-evidence` from `validityCollection.publishable !== true` (`scripts/release.ts:314`) |

So an incomplete bundle **does** produce an observable publication block; it is not merely advisory. The missing-section list, however, is advisory only (stage 5) and can be empty for an incomplete bundle whose only gap is V12.

## What is NOT settled / not wired

1. **No in-season state mutation.** No agent tool in `exportToolSchemas()` assembles or writes evidence; a 365-day tool session cannot produce or settle V1–V13. `get_validity_status` is read-only and reports only the gate ids. The evidence loop is entirely an offline ops/CLI path.
2. **Publication is a dry run.** An approved `farmbench publish` returns `emitted:false` with the note "publication approved; no artifact emitted by this dry-run CLI" (`src/farmbench/cli.ts:315-325`). Nothing is written to a leaderboard or settlement from that command.
3. **No evidence-completeness consumption by scoring or season reports.** `src/farmbench/runner/`, `src/farmbench/season/reports.ts` and the engine never read `validityEvidenceComplete`; `src/farmbench/season/cli.ts:295-330` builds a separate release report for board writing that also depends on the same strict profile.
4. **The season evidence producer is partial.** `farmbench season evidence --out` writes only `{v3, v6, v7}` (`src/farmbench/season/cli.ts:543-556`), so it cannot populate `dist/validity-evidence-input.json` either.

## Verdict

The block is observable and fail-closed at the CLI and workflow axis, but there is no settlement of the evidence in the 365-day game or in a published artifact. The release path is additionally permanently blocked by V12/V13 and the missing base producer.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: observable block, no settlement; advisory gap report.
