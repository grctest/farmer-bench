---
lat:
  require-code-mention: true
---
# Server dashboard tests

Dashboard test specifications for src/_elysia/app/tests, one section per test file.

## autoplay

Verifies dispatcher-backed autoplay: reads the farm and advances a phase; runs a full no-op year through the dispatcher.

Covers [[src/_elysia/app/tests/autoplay.test.ts]] with 2 tests.

## baseline-evidence

Verifies baseline evidence: supplied NAV and finalHash are claims, never recomputed; every baseline row carries a NAV row and operators also a hash row; seeds appear only as one-way sha256 digests.

Covers [[src/_elysia/app/tests/baseline-evidence.test.ts]] with 5 tests.

## domain-coverage

Verifies domain capability desk slice: rows cover the active enterprises with engine state and no invented domain.

Covers [[src/_elysia/app/tests/domain-coverage.test.ts]] with 1 tests.

## gate-desk

Verifies gate desk projection: the infrastructure desk carries the gate access slice.

Covers [[src/_elysia/app/tests/gate-desk.test.ts]] with 1 tests.

## inbox

Verifies inbox entries for turn results: informational results keep their plain text; successful write results are named as done; refused write results are named as refused and keep the code.

Covers [[src/_elysia/app/tests/inbox.test.ts]] with 6 tests.

## job-persistence

Verifies job history persistence: round-trips bounded history and marks interrupted jobs failed; a missing or corrupt history file reads as empty.

Covers [[src/_elysia/app/tests/job-persistence.test.ts]] with 2 tests.

## jobs

Verifies child process environment: keeps only allowlisted variables; forces the configured data directory; drops undefined values.

Covers [[src/_elysia/app/tests/jobs.test.ts]] with 3 tests.

## kinds

Verifies job command building: generates a unique season id when none is given; keeps an explicit season id; forwards the small-sample flag.

Covers [[src/_elysia/app/tests/kinds.test.ts]] with 5 tests.

## lens-evidence

Verifies lens evidence: reads the committed artifact and reconciles every lens; discloses the unprofitable fixture seed instead of grading it; a flipped pass flag is a mismatch, never hidden.

Covers [[src/_elysia/app/tests/lens-evidence.test.ts]] with 6 tests.

## memory-desk

Verifies memory desk projection: publishes notebook sections, archive page, overflow and scratchpad; bounds the archive page and marks over-long values truncated; keeps the notebook available before any memory is written.

Covers [[src/_elysia/app/tests/memory-desk.test.ts]] with 3 tests.

## observation

Verifies turn context desk projections: projects bounded desk views alongside the flat context; the ledger desk publishes the trial balance and cash bridge; weather outlook rows carry their source and estimate tag.

Covers [[src/_elysia/app/tests/observation.test.ts]] with 37 tests.

## preview-details

Verifies previewDetails: flattens nested objects into dotted keys; keeps strings and booleans and skips nullish values; summarizes primitive arrays as a count.

Covers [[src/_elysia/app/tests/preview-details.test.ts]] with 10 tests.

## prompt-budget

Verifies prompt budget review: has nothing to review without recorded turns; an untrimmed turn yields an honest empty trim list; a trimmed turn carries steps, counts, ids and enabling tools.

Covers [[src/_elysia/app/tests/prompt-budget.test.ts]] with 6 tests.

## protocol

Verifies job request protocol: accepts a minimal season request; accepts a bounded run request; accepts an ai run season id and a small-sample season.

Covers [[src/_elysia/app/tests/protocol.test.ts]] with 12 tests.

## provider-keys

Verifies provider key store: seeds from the environment without persisting anything; persists dashboard keys owner-only and never exposes the full value; deleting removes the key and shadows the environment across restarts.

Covers [[src/_elysia/app/tests/provider-keys.test.ts]] with 9 tests.

## provider-models

Verifies provider model catalog: caches until the ttl, shares in-flight loads, and refreshes; separates cache entries per endpoint key; lists mock models with preflight state; serves the cached catalog over HTTP, revalidates after a key revision, and rejects unknown providers.

Covers [[src/_elysia/app/tests/provider-models.test.ts]] with 4 tests.

## records

Verifies farm entity records: collects ids from nested state collections; keys a nested block by its field so two orchards stay distinct; keeps the parent kind for generic record containers.

Covers [[src/_elysia/app/tests/records.test.ts]] with 6 tests.

## redact

Verifies config redaction: never serializes the provider key; projects unconfigured providers without inventing a mask; keeps only finite numeric entries.

Covers [[src/_elysia/app/tests/redact.test.ts]] with 8 tests.

## run-ref

Verifies run references: round-trips a valid identity; rejects a path separator in a segment; rejects a null byte in a segment.

Covers [[src/_elysia/app/tests/run-ref.test.ts]] with 11 tests.

## security-summary

Verifies V9 security summary: absent evidence is unavailable or not scanned, never clean; an exposed but undeclared tool fails the boundary row; a secret hit reports a count and never a value.

Covers [[src/_elysia/app/tests/security-summary.test.ts]] with 7 tests.

## security

Verifies host header parsing: parses host and port; parses an IPv6 literal; parses a bare host.

Covers [[src/_elysia/app/tests/security.test.ts]] with 14 tests.

## seed-desk-ticket

Verifies seed desk ticket: projects a signed seed programme contract as a seed ticket.

Covers [[src/_elysia/app/tests/seed-desk-ticket.test.ts]] with 1 tests.

## serve-args

Verifies serve argument parsing: uses localhost defaults; parses flags with values; rejects an unknown flag.

Covers [[src/_elysia/app/tests/serve-args.test.ts]] with 6 tests.

## server-settings

Verifies server settings: defaults and source; dashboard persistence; reset; invalid input; child environments; HTTP routes.

Covers [[src/_elysia/app/tests/server-settings.test.ts]] with 9 tests.

## session-status

Verifies session status for farm outcome: only a finished season is completed; a failed run is never reported as completed; a branch reports the absolute horizon, not the remaining span.

Covers [[src/_elysia/app/tests/session-status.test.ts]] with 4 tests.

## sse

Verifies SSE stream: frames named events with monotonic ids; honors explicit ids and replays after a last event id; caps the replay ring.

Covers [[src/_elysia/app/tests/sse.test.ts]] with 3 tests.

## validity-summary

Verifies validity summary: all evidence present yields every row passing and release ready; a present but unverified manifest fails instead of passing; an absent manifest is not reported.

Covers [[src/_elysia/app/tests/validity-summary.test.ts]] with 20 tests.

## operator-auth

Verifies operator cookies: parses bounded cookie headers and ignores malformed entries; serializes HttpOnly, SameSite, path, age, and secure attributes; creates, slides, revokes, and expires sessions.

Covers [[src/_elysia/app/tests/operator-auth.test.ts]] with 11 tests.

