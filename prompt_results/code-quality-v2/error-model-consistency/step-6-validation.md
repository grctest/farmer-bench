# Step 6 — Validation posture

## Command-based validation intentionally skipped

**Per operator instruction (hard override), no command-based validation was run.**
No `bun`, `bun test`, `bun run types`, `bun run check`, error-model unit tests,
benchmarks, CLI probes, or `lat check` execution were performed. This audit used
only the Read, Grep, and Glob tools plus direct reads of `lat.md/` documents.
Consequently there is **no command output attached as evidence**; every finding
is supported solely by exact `file:line` citations from current source/docs.

This differs from the original prompt's §3.6 and §6, which ask to attach
`bun run check`, error-model test, and `lat check` output. That evidence
requirement is superseded by the operator's resource rule.

## Evidence actually used

- Authoritative definitions: `src/farmbench/core/errors.ts`,
  `src/farmbench/tools/tool-codes.ts`, `src/farmbench/tools/registry-types.ts`,
  `src/farmbench/providers/types.ts`, `src/farmbench/core/fallback-warnings.ts`.
- Behavior sites: `src/farmbench/runner/dispatcher.ts`,
  `src/farmbench/runner/tool-validation.ts`, `src/farmbench/providers/session.ts`,
  `src/farmbench/season/{attempt,orchestration}.ts`, affected tool registries.
- Tests read as specifications (not executed):
  `tests/unit/core/errors.test.ts`, `tests/unit/tools/boundary.test.ts`.
- Design docs: `lat.md/error-model.md`, `lat.md/core-primitives.md`,
  `lat.md/design-decisions.md`, `lat.md/tool-domains.md`, `lat.md/public-api.md`,
  `README.md`, `CONTRIBUTING.md`.

## Proposed validation for the later implementation request (NOT run)

When a follow-up implements the proposed fixes, the operator's usual gates would
be: `bun run types`, `bun run check`, the error-model unit tests
(`tests/unit/core/errors.test.ts`, `tests/unit/tools/boundary.test.ts`), and
`lat check` (required by `AGENTS.md`). Specific new assertions proposed in
`findings-and-fixes.md`:

- A unit test that a stubbed helper throwing a non-`Error` still yields a string
  message at every migrated extractor site (already present for
  `classifyToolError` at `tests/unit/tools/boundary.test.ts:116-141`).
- A unit test pinning the 2,048-char bound on `AttemptHarnessFailure.message`
  and `recordHarnessFailure` message if F-03 is implemented.
- A grep-based check rejecting new inline
  `instanceof Error ? error.message : String(error)` copies in `src/farmbench/`.
- A doc consistency check reconciling `lat.md/error-model.md:15` with the
  dispatcher wire contract, then `lat check`.

No golden or API-manifest changes are proposed by this audit, so the
`Golden-Update: true` trailer rule in `README.md:50` / `CONTRIBUTING.md:30-32`
is not triggered by these text-only proposals.
