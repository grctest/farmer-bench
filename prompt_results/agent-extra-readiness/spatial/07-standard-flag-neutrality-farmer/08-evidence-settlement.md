# 8. Evidence and settlement

Goal: does a fixed-seed 365-day year produce observable evidence that explicit
flags are hash-neutral, or is the mechanic cosmetic?

## What we observed

- Fixed-seed (`seed: '1'`) probes produce deterministic, reproducible
  fingerprints across runs. The default and explicit-equal runs are
  byte-identical at opening, 16 phases and 40 phases (see `04-hash-neutrality.md`).
  This is observable and repeatable evidence.
- Non-default spatial flags are visible in the config (`get_run_config`) but
  have **no settlement effect**: no cash, inventory, NAV, grid moisture or
  crop outcome changed in the probes. The mechanic is cosmetic.
- The invariant gate accepts every override
  (`assertRunConfig`, `invariants-advanced-systems.ts:557`), so a run with
  arbitrary spatial flags can settle to a "completed" outcome and be scored
  without any warning that the flags did nothing.

## Year-scale evidence gap

- A 365-day run was not executed (cost ~10 s+ per simulated day here). The
  audit therefore used 40 phases (10 days) plus source verification.
- The prompt's "committed seed-1 reference artifacts" do not exist in this
  repo: the only committed golden is
  `tests/golden/noop-run.test.ts` with
  `NOOP_GOLDEN_SEED = 'farmbench-noop-golden-v1'` and a 24-tick horizon.
  There is no seed-1 year hash chain to compare against.
- Consequence: we can prove the flags are inert for the first 10 days and
  from source for the whole year (no consumer exists), but we cannot produce
  a fixed-seed 365-day hash pair from this environment.

## Fixes

- Add a committed fixed-seed (e.g. seed 1) year-scale neutrality fixture to
  the golden suite: opening hash plus sampled tick hashes for
  implicit-default and explicit-equal runs, asserting equality.
- Add a validity gate that runs the same seed with `gridEnabled:false` and
  fails if the stateHash differs (or asserts it is rejected at config
  resolution once F1 is fixed).
- Record the spatial config in the run archive manifest so post-hoc evidence
  can distinguish "flag was a no-op" from "flag changed physics".
