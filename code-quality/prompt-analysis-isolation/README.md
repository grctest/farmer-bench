# Prompt-analysis isolation — read-only audit index

This folder is a **read-only, analysis-only audit** of FarmBench's boundary between
the shipped product and its prompt-driven analysis scaffolding. It follows
`code-quality-prompts/17-prompt-analysis-isolation.md` in full, including its
"ANALYSIS ONLY — READ-ONLY AUDIT" banner. No source, test, config, `lat.md/`,
generated file, prompt folder, or audit-output folder was changed — not one line.
Every "fix" below is a **proposal** recorded in `findings-and-fixes.md` for a
later, explicitly authorized implementation pass.

## Documents

| Document | Contents |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings (Evidence / Effect / Fix), exact file + symbol + line, proposed replacement wording, final production-path grep, and recommended fix order. |
| [step-1-search.md](step-1-search.md) | Search scope, exact patterns, commands, raw results, and per-area counts. |
| [step-2-classification.md](step-2-classification.md) | Legitimate documented concept vs. concrete audit-folder/output-file reference, with decision rules and a classification table. |
| [step-3-remove-coupling.md](step-3-remove-coupling.md) | Concrete couplings found and the exact proposed removals/rewords (not applied). |
| [step-4-keep-behavior.md](step-4-keep-behavior.md) | User-facing strings, result codes and control-flow parity check; no behavior-changing edit is proposed. |
| [step-5-build-artifacts.md](step-5-build-artifacts.md) | Generated/operational artifact inspection: `api-manifest.json`, `docs/reference/tools/**`, docs tooling, and the file-size baseline. |
| [step-6-validation.md](step-6-validation.md) | `bun run check`, `bun test`, `lat check`, docs-generator inspection, final grep, and environment blockers with key output. |

## Headline result

The runtime surface is already clean: **zero** references to any prompt folder or
audit output folder were found in `src/**`, in the generated
`src/farmbench/api-manifest.json`, in `docs/reference/**`, or in
`README.md`/`CONTRIBUTING.md`. All `prompt` and `scenario` occurrences in runtime
code are legitimate provider-prompt and benchmark-scenario domain concepts.

Three real couplings remain outside `src/`:

1. `scripts/file-size-baseline.json:2-3` baselines two files inside the
   `agent-extra-readiness/` audit output folder, so a production gate depends on
   analysis output files.
2. `lat.md/agent-readiness.md:49` contains a **broken** wiki link to the prompt
   folder path `prompts/environmental-prompts/README.md` (one of 14 `lat check`
   failures).
3. Two non-readiness architecture/domain docs (`lat.md/scheduler.md:69`,
   `lat.md/crop-operations.md:51`) link directly to audit output `findings-and-fixes.md`
   files, and a family of test files/docstrings encodes `agent-readiness-v2` /
   audit-wave lineage.

## Grounding and method

Design intent was read from the non-test `lat.md/` graph (notably `lat.md/lat.md`,
`lat.md/navigation.md`, `lat.md/architecture.md`, `lat.md/agent-readiness.md`,
`lat.md/testing-readiness.md`, `lat.md/scripts-and-tooling.md`), plus `README.md`
and `CONTRIBUTING.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and
`deferred/` were deliberately excluded as design sources. `lat search` was
attempted but returned no results (no semantic index available), so grounding used
`lat locate`/direct reads and `lat check` output instead.

A fixed seed (`--seed 1`) was used for the documented CLI/test intent; no live
model provider was invoked. Validation used the pinned Bun 1.3.14 binary at
`/workspace/.tools/bun1314/bin/bun`; a transient `GIT_CONFIG_*` env var was used
solely to work around an environment-level git safe.directory error (no file or
config in the repository was modified).
