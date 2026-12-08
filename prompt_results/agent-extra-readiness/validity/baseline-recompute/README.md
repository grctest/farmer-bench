# Baseline recompute audit

**Lens:** baselines are re-run from committed seeds, not trusted as supplied evidence.
**Entity:** FarmBench baseline release gate (`src/farmbench/validity/baselines.ts`).
**Verdict:** Fully functional (committed release path).
**Technical result:** The release workflow runs `validity:gates --baseline committed` before golden, and `evaluateRecomputedBaselineReleaseGate` re-runs every operator baseline and the survivalist heuristic from their committed seeds, comparing NAV, finalHash and outcome. Supplied NAV/hashes are treated as claims. The non-recomputing `evaluateBaselineReleaseGate` remains exported and trust-based, and the file-supplied path accepts arbitrary seeds.
**Economic result:** No NAV/score change. Baseline seeds are deterministic reference runs and are all unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents in `docs/reference/scripted-year-baseline.json`).

Original verdict -> enhanced verdict: **Fully functional (committed release path) -> Fully functional (committed release path)** (unchanged).

## Enhancement pass

Re-verified against current source (read/grep only; no runtime, no `bun test`, no lat CLI): 3 confirmed (BASE-01..03), 1 corrected (BASE-04 scope), 0 invalidated, 0 new. BASE-04: the emitted artifact records `days`, but `parseBaselineGateInput` discards it, so the horizon is unbound rather than unrecorded. Counts remain 0 Critical / 0 High / 1 Medium / 3 Low.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Committed seeds documented |
| 2 Input parse | [stage-2-input-parse.md](./stage-2-input-parse.md) | Parses as claims; no seed binding |
| 3 Committed-seed rerun | [stage-3-committed-seed-rerun.md](./stage-3-committed-seed-rerun.md) | Live, real rerun |
| 4 Hash check | [stage-4-hash-check.md](./stage-4-hash-check.md) | Baseline hashes verified |
| 5 NAV check | [stage-5-nav-check.md](./stage-5-nav-check.md) | NAV verified, 1-cent heuristic tolerance |
| 6 Trust probe | [stage-6-trust-probe.md](./stage-6-trust-probe.md) | Strict path refuses unverified claims |
| 7 Release decision | [stage-7-release-decision.md](./stage-7-release-decision.md) | Hard exit on failure |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Release-enforced; runtime not re-probed |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (audit brief). The baseline gate defaults to 365 days and its committed artifact uses seed 1. Runtime not re-probed.
