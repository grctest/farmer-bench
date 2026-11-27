# Test-spec alignment audit — index

Read-only audit of the `lat.md/tests/**` enforcement model against test code. Role: test-suite owner reconciling enforced spec sections and `@lat:` backlinks. No source, test, config, or `lat.md/` file was changed.

## Evidence legend

- **source-verified** — claim checked against a current file/symbol in this tree (line numbers quoted).
- **runtime-probed** — claim checked by a command actually run in this session; command and exit code quoted.
- **not run** — no claim made.

## Steps

1. [Spec inventory](step-1-spec-inventory.md) — every leaf spec, overview length, purpose.
2. [Code coverage](step-2-code-coverage.md) — `@lat:` placement and counts.
3. [Fix missing links](step-3-fix-missing-links.md) — proposed backlink repairs.
4. [Split over-broad specs](step-4-split-over-broad-specs.md) — proposed spec splits.
5. [Keep descriptions truthful](step-5-keep-descriptions-truthful.md) — prose vs assertion drift.
6. [Validation](step-6-validation.md) — `lat check`, `bun test`, `bun run check` output.

## Findings

[Severity-ranked findings and exact file/symbol fixes](findings-and-fixes.md).

## Verdict

Verdict: **PARTIAL / governance gap in the largest spec file**. `lat check` passes, but the enforcement flag is missing on the 3,109-line `unit-engine.md` spec (513 leaf sections), so the tool skips the code-mention check there. The prompt's own premise that `lat.md/tests/tests.md` carries `require-code-mention: true` is stale.

## Shared gate evidence (runtime-probed)

- `./node_modules/.bin/lat check` → `All checks passed in 33.0s` (exit 0).
- `bun run check` → exit 1, fails at `file-size` before reaching `lat check` stages (see step 6).
- `bun test` → partial run, 10 failures and terminated at the 600 s tool timeout; failures are missing `plan-prompt/**` fixtures and a 5 s `anti-mint` timeout (see step 6).
