# Step 6 — Validation

This document implements prompt §3.6. All commands were read-only checks against the current tree; none was used to change repository state. Raw outputs are in [validation-evidence.md](validation-evidence.md).

| Command | Exit | Result |
|---|---|---|
| `bun --version` | 0 | `1.3.14` (matches pinned engine) |
| `bun run types` (`tsc --noEmit`) | 0 | PASS |
| `bun test --coverage tests/unit/core … tests/unit/persistence` | 0 | PASS — 196 pass / 0 fail, 33 files |
| `bun test --coverage tests/unit/core tests/property/core` | 0 | PASS — 57 pass / 0 fail, 13 files |
| `bun test --coverage tests/unit/core/money.test.ts tests/property/core/money.test.ts tests/unit/p0-canonical-persistence.test.ts` | 0 | PASS — money.ts 94.31% lines, 61/72/75/143/154–156 uncovered |
| `bun test --coverage tests/unit/core/calendar.test.ts tests/unit/catalog/calendar.test.ts tests/property/engine/seasonal-boundaries.test.ts tests/unit/engine/p2-capacity-night-controls.test.ts tests/unit/runner/phase-ownership.test.ts` | 0 | PASS — calendar.ts 93.96% lines, 96/99/114/124/137/160/166/206 uncovered |
| `bun test --coverage tests/unit/runner/dispatcher.test.ts tests/unit/runner/invoke-guards.test.ts tests/unit/runner/dry-run-safety.test.ts` | 0 | PASS — tool-codes.ts 120–133 uncovered |
| `bun test --coverage <six injury-related suites>` | 0 | PASS — tool-codes.ts **127–132 still uncovered** |
| `bun test --coverage tests/unit/providers` | 0 | PASS — prompt.ts 517–522/610–611 uncovered; types.ts 100% |
| `bun test --coverage tests/unit/engine/tick.test.ts tests/unit/engine/invariants.test.ts tests/unit/engine/tick-completeness.test.ts tests/unit/engine/state-immutability.test.ts` | 0 | PASS — tick.ts 100% |
| `timeout 840 bun test --coverage` (full suite) | **124** | TIMEOUT at 840 s; pre-existing failures emitted (see blockers) |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts` | **1** | Reproducible failure: 37 pass / 1 fail |
| `lat check` (lat_* tool) | n/a | **"Check failed"** (no detail exposed) |
| Read-only backlink heuristic (`/tmp/opencode/lat-ref-check.ts`) | 0 | 1480 `@lat:` refs, 3 unresolved heading chains |
| Read-only source-symbol / link / paragraph heuristics | 0 | 0 suspicious symbol links, 0 broken relative links, 0 over-long leading paragraphs |

## Validation blockers (out of scope; do not "fix" by loosening tests)

1. **Full suite does not finish**: `timeout 840 bun test --coverage` exited 124. Two failures were emitted before the cap: `tests/unit/cli.test.ts` "runs the scored scripted farm-year driver" timed out after 90,000 ms (wall time 276,637.76 ms), and `tests/unit/zz-todo-v3-contracts.test.ts` failed on an unexpected stderr warning. The latter reproduces in isolation (`37 pass / 1 fail`, exit 1). These are baseline failures, unrelated to any proposed test.
2. **`lat check` is red**: the provided tool returns only `Check failed`. My read-only heuristic found 3 dangling test `@lat:` backlinks, which are concrete spec-enforcement defects:
   - `tests/unit/p0-canonical-persistence.test.ts:41` → `unit-core#Core unit tests#canonical state invariants` (no such section)
   - `tests/unit/p0-canonical-persistence.test.ts:137` → `unit-persistence#Persistence unit tests#P0 persistence invariants` (no such section)
   - `tests/unit/validity/release-verifiers.test.ts:79` → `unit-validity#Validity unit tests#release verifiers` (no such section)
3. **No `lat` CLI on PATH**: `lat: command not found`; the `lat_check` tool does not surface detailed errors. Read-only scripts were used to approximate the failing checks.

## Gate status after proposed (future) implementation

The proposed test/spec additions would require re-running the full gate chain (`bun run check`), but the baseline blockers above must be cleared first; the analysis itself leaves all gates in their current state.
