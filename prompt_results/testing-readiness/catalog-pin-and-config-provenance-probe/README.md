# Catalog pin and configuration provenance probe

Comparability audit: a run must pin its catalog and behaviour-affecting
configuration at creation, refuse a mid-season swap, and never let two
differently configured runs share one leaderboard row.

## Verdict

**Partially functional.** The catalog is content-hashed at load and the pin is
recorded in `run_meta`, the run manifest and result provenance; `restoreRun`
refuses a mismatched hash. But the pin is **not enforced at the real reopen
seams** (CLI replay, replay-resume, the live human-session restore), because
those build a session from whatever catalog is on disk and only echo the
recorded hash. Run identity also omits behaviour-affecting configuration, and
the scored CLI run persists an opening state built from a different config than
the run that produced the terminal state.

## Evidence setup

- Seeds: 1 (and 2 where a second seed is illustrative). Ruleset: `realism_v1`.
  Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No model provider, no test suite. Evidence is
  `source-verified` only; no file outside this target folder was modified.
- Docs read: `README.md` and the non-test `lat.md/*.md` pages, with
  `provenance-integrity`, `validity`, `runner-internals`, `design-decisions`,
  `architecture`, `catalog-loaders` and `persistence-formats` as the
  load-bearing ones.

## Provenance paths

| Document | Path | Objective |
| --- | --- | --- |
| [01-pin-at-creation.md](01-pin-at-creation.md) | `createRun` / `createManagedRun` | 1. Pin at creation |
| [02-no-hot-swap.md](02-no-hot-swap.md) | reopen seams and in-memory bundle | 2. No hot swap |
| [03-config-in-provenance.md](03-config-in-provenance.md) | run manifest, identity, opening state | 3. Config in provenance |
| [04-publication-gate.md](04-publication-gate.md) | V1 fairness, adapter drift, board rows | 4. Publication gate |
| [05-replay-uses-the-pin.md](05-replay-uses-the-pin.md) | `replay`, `replay --resume`, verify-run | 5. Replay uses the pin |

## Findings

Critical 0, High 0, Medium 2, Low 3. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
