# 9. Compare

## Contract
`runCompareArchivesCommand` calls the production archive comparison, not a test-only dead helper (`lat.md/cli-commands.md`, `lat.md/validity-evidence.md#Archive and drift comparison`).

## Evidence
- Code: `src/farmbench/cli/commands/compare-archives.ts#runCompareArchivesCommand` verifies both bundles with `verifyRunBundle` and calls `compareRunArchives` from `src/farmbench/validity/bundles.ts` (production helper).
- Command: `compare-archives /tmp/fb-cli/run.tar.gz /tmp/fb-cli/run.tar.gz` → exit 0, `{ kind: compare_archives, ok: true, sameRunId: true, sameRootHash: true, differences: [], identical: true }`.
- Route aliases: `compare-archives` and `compare_archives` both accepted.

## What works
- Uses the production comparison and reports identical/differences.

## Gaps
- **P2**: the command returns exit 0 regardless of `comparison.identical` (it only exits 1 on an exception). A non-identical comparison is reported in JSON only, so shell scripts cannot fail on drift without parsing.
- The route accepts exactly 3 argv entries; extra flags exit 2.

## Fix
- Return exit 1 when `!comparison.identical` (or add a `--fail-on-difference` flag) and document it.

