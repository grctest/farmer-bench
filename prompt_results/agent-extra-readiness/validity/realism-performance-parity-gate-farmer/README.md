# Realism-performance-parity-gate audit

Narrow validity lens: enabling realism must stay inside published performance
budgets without changing `standard` run hashes.

- Entity: FarmBench realism/performance parity.
- Prompt: `prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md`
- Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
  Runtime **not re-probed**.

## Overall verdict

**Partially functional.** The `standard` hash/NAV parity claim is supported by
the zone fallback: `zoneCropValues` returns `null` when a field has no live zone
stands, so scoring falls back to the field stand with no double count
(`src/farmbench/engine/realism/zone-nav.ts:21-36`). The sharded-vs-inline
parity check is real but its "bit-identical" claim is not guaranteed by the
arithmetic: the sync path accumulates one running sum while the sharded path
sums per-shard partials in key order (`kernels.ts:60-76` vs `shards.ts:125-131`),
so float non-associativity can make `Object.is` fail at shard counts above 1.
Budget coverage does not distinguish realism-heavy cases, and the profile has
no before/after p95 pair.

Technical result: parity is checked and can block release; the labels and
evidence shape are incomplete.

Economic result: not applicable.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Ruleset parity | [stage-01-ruleset-parity.md](stage-01-ruleset-parity.md) | Fully functional (source-level) |
| 2 Sharded vs inline | [stage-02-sharded-vs-inline.md](stage-02-sharded-vs-inline.md) | Partially functional |
| 3 Budget coverage | [stage-03-budget-coverage.md](stage-03-budget-coverage.md) | Partially functional |
| 4 Regression detection | [stage-04-regression-detection.md](stage-04-regression-detection.md) | Partially functional |
| 5 Evidence | [stage-05-evidence.md](stage-05-evidence.md) | Partially functional |

## Enhancement pass

Re-verified against current source (no runtime re-probe). Counts: 3 confirmed,
0 corrected, 0 invalidated, 3 new. Verdict:
`Partially functional -> Partially functional` (unchanged). New:
`REQUIRED_PROFILE_LABELS` is unenforced (NEW-01), `verifyNightCloseParity` is
dead (NEW-02), and `--profile` exits 0 on a p95 breach (NEW-03).

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
