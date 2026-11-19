# Deferred — parked, out of scope for the current work sequence

This folder holds audit concerns explicitly parked by the operator. Do not pull
these into the `todo/` work sequence without explicit re-approval.

## Contents

- `security.md` — moved from `code_audit/security.md`. Covers SEC-1..SEC-10:
  path traversal via `dir` args, bundle size/count limits, Ollama SSRF,
  secret-redaction gaps, swallowed-error fallbacks, `play` input caps,
  lockless archive/verify, unvalidated SQLite JSON reads, silent tool-arg
  coercion, clamp/overflow edges.

## Rules

1. `todo/` tasks must not silently fix deferred items. If a todo task touches a
   deferred path (e.g. archive/bundle I/O, `dir` handling, logger redaction),
   keep behavior identical and note the interaction in the task's Risks section.
2. Re-activating anything here = move the specific SEC item back into a new
   `todo/` task with its own acceptance criteria. Do not bulk-reactivate.
3. Source of truth for the parked content is this folder, not `code_audit/`
   (the file was moved, not copied).
