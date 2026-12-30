# Verification log

Audited 2026-12-30 against the current `src/` and `lat.md/` tree.

## Source anchors

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `src/farmbench/validity/errata.ts#requiresRerunForRuleChange` | yes | yes | `evaluateRuleChangeRerun` (errata.ts:80), `errataGateEvidence` (errata.ts:209) |
| `src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError` | yes | yes | `assertReplacementChain` (retention.ts:108) → `assertReplacementEvidence` (reports.ts:730) |
| `src/farmbench/validity/bundles.ts#detectAdapterDrift` | yes | yes | `assertSameAdapterEntry` (bundles.ts:136) → `evaluateDisclosureGate` (disclosure.ts:191) |
| `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` | yes | yes | `orchestrateSeason` (orchestration.ts:552) |
| `src/farmbench/season/reports.ts#buildSeasonLeaderboard` | yes | yes | `buildSeasonReport` (reports.ts:352,357) |

## Documentation anchors

- `lat.md/validity.md#Publication gates` — resolved
- `lat.md/season-workflows.md#Reports` — resolved
- `lat.md/validity-evidence.md#Baselines` — resolved
- `lat.md/validity-evidence.md#Errata and retention` — resolved
- `lat.md/season-workflows.md#Cost and closure reporting` — resolved

## Runtime probes

1. **Fixed-seed season**: `bun src/farmbench/cli.ts season --provider scripted
   --seed 1 --runs 1 --days 365 --season probe-365 --data-dir /tmp/fbprobe365
   --allow-small-sample` → manifest written, report build failed on
   `validateRunResultRecord` (`fieldTileNavCents`, `npcCapacityAdjustmentCents`).
2. **Drift**: `detectAdapterDrift` on changed rules/scoring → `true`; same → `false`.
3. **Rerun**: stale manifest → `pass: false`; fresh → `pass: true`; empty → `false`.
4. **Retention**: `provider_failure` replacement throws; seed mismatch throws.
5. **Manager**: `replaceHarnessFailedAttempt` rejects `provider_failure`, accepts
   archived `harness_error` with seed preserved.
6. **Publish gate**: `evaluatePublicationGate` with `--changed-rules` and stale
   `--rerun-evidence` attaches `rerun: {required:true, pass:false}`.
7. **Season report path**: not reachable end-to-end because of the schema defect.

## Notes

- `scripts/release.ts#runReleaseWorkflow` could not be run in this workspace
  because it requires a clean git working tree (the workspace has many untracked
  files); its rerun decision delegates directly to the validity function probed
  in item 3.
- No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
