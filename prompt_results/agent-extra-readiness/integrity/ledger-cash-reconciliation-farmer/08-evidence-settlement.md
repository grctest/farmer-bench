# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show cash and ledger reconciling at every posting, or is the check advisory?

## What works

- The check is enforced, not advisory: a mismatch throws and rejects the commit.
- Because everything is deterministic, a fixed-seed run can be replayed and each snapshot re-verified; `verify-run` additionally runs the hub before manifest/archive checks (`src/farmbench/cli/commands/verify-run.ts` line 28).

## What is broken or missing

- No committed artifact records a deliberately mismatched posting being rejected; the evidence is the code path plus unit tests (committed-artifact test specifications under `lat.md/tests/unit-core.md`).
- No probe was executed in this audit.

## Evidence

- Source-verified; committed test specifications.
