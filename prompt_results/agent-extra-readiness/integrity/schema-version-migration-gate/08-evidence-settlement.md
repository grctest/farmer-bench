# Stage 8 — Evidence and settlement

Question: does a fixed-seed year plus `tests/unit/persistence/run-store.test.ts` show migration-before-read enforced, or can a row slip through?

## What works

- The unit harness named by the prompt (`tests/unit/persistence/run-store.test.ts`, plus `integrity.test.ts`) exercises legacy/future stores per the committed test specification `lat.md/tests/unit-catalog.md` (committed-artifact).
- The gate code is small, total and fail-closed: exact version for reads, forward migration for writes.

## What is broken or missing

- No runtime probe was executed here: the Bun runtime is not installed in this environment, so the named harness could not be run. The source-verified conclusion is that a row cannot slip through a path that opens the store.

## Evidence

- Committed-artifact: test specifications. Source-verified: gate code.
