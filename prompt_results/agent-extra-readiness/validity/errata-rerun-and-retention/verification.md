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

## Implementation verification (2027-01-01)

Commands run against the fixed working tree:

| Command | Result |
|---|---|
| `bun test tests/unit/season/rule-change-rerun.test.ts` | pass — 4 tests, 14 assertions (includes new `errataRequiresRerun` case) |
| `bun test tests/unit/season/orchestration-report.test.ts -t "rule-change rerun"` | pass — new `writeSeasonReport refuses a required stale rule-change rerun` test |
| `bun test tests/unit/tools/registry-inventory.test.ts` | 5 pass / 1 fail — `get_validity_status orients the validity surface` passed (new errata/retention policy assertions); the failing `the agent tool set is exactly the canonical union` test is an unrelated pre-existing tool-name drift |
| `bunx biome check --diagnostic-level=error <10 touched files>` | pass — no errors (3 warnings about optional-chain style) |
| `bunx lat check` | exits 1 with 309 pre-existing errors across the shared tree; no new error on the edited `validity.md`, `validity-evidence.md`, `season-workflows.md` or `cli-commands.md` lines |
| `bun run scripts/check-unused-exports.ts` | fails on unrelated new unused exports from parallel work; `requiresRerunForRuleChange` is no longer reported |
| `bun run types` (`tsc --noEmit`) | environment-limited: timed out at 180 s (`SIGTERM`, exit 124); a scoped tsconfig also timed out |

### Fixed-seed CLI probes

```
# Stale rerun evidence is refused and no report is written
bun src/farmbench/cli.ts season --provider scripted --seed 1 --runs 1 --days 1 \
  --season probe-stale --data-dir /tmp/fbprobe-stale --allow-small-sample \
  --changed-rules rulesHash --rerun-evidence /tmp/rerun-stale.json
# exit 1: "Season report write failed ... Cannot write a season report whose
# rule-change rerun is not satisfied: 1 stale attempt(s)"
# /tmp/fbprobe-stale/seasons/~probe-stale/ contains manifest.json, progress.jsonl

# A fresh season after a rule change passes and records the decision
bun src/farmbench/cli.ts season --provider scripted --seed 1 --runs 1 --days 1 \
  --season probe-fresh --data-dir /tmp/fbprobe-fresh --allow-small-sample \
  --changed-rules rulesHash
# exit 0; report.json contains:
#   "ruleChangeRerun": { "required": true, "errataRequiresRerun": false,
#                        "freshCount": 1, "staleCount": 0, "pass": true }

# A 1-day fixed-seed season now builds and writes its report/leaderboard
bun src/farmbench/cli.ts season --provider scripted --seed 1 --runs 1 --days 1 \
  --season probe-f1 --data-dir /tmp/fbprobe-f1 --allow-small-sample
# exit 0
```

`bun src/farmbench/cli.ts --help` now lists `--changed-rules <csv>` and
`--rerun-evidence <path>` on the `validity` and `publish` usage lines.
