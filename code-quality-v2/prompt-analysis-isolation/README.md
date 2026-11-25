# Prompt-analysis isolation — read-only audit (v2)

Analysis-only audit of the boundary between FarmBench's shipped surfaces and its
prompt-driven analysis scaffolding. Follows
`code-quality-prompts/17-prompt-analysis-isolation.md` with operator overrides:
output root is `code-quality-v2/prompt-analysis-isolation/`, **analysis only**
(no source/test/config/`lat.md/`/generated/prompt/audit-output file changed),
no command-based validation or shell grep, and prior audits used only as a
light cross-check.

Every "fix" in this folder is a **text-only proposal** in
`findings-and-fixes.md`. No code was edited.

## Documents

| Document | Contents |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact paths/symbols, concrete before/after proposals, evidence citations, and in-scope vs out-of-scope split. |
| [step-1-search.md](step-1-search.md) | Exact patterns and static per-area search results (Read/Grep/Glob tools only). |
| [step-2-classification.md](step-2-classification.md) | Decision rules and classification table: legitimate concept vs concrete audit-folder/output-file reference. |
| [step-3-remove-coupling.md](step-3-remove-coupling.md) | Couplings still present and the exact proposed removals/rewords (not applied). |
| [step-4-keep-behavior.md](step-4-keep-behavior.md) | User-facing strings, result codes and control-flow parity check; no behavior-changing edit proposed. |
| [step-5-build-artifacts.md](step-5-build-artifacts.md) | Static inspection of generated/operational surfaces (manifest, tool docs, size gate). |
| [step-6-validation.md](step-6-validation.md) | Static search evidence; explicit statement that command-based validation and the live final grep were intentionally skipped per operator instruction. |

## Headline result

The runtime/generated surfaces remain clean: **zero** concrete references to any
prompt folder or audit output folder in `src/**` (including
`src/farmbench/api-manifest.json`), `docs/**`, root `README.md`,
`CONTRIBUTING.md`, or `package.json`/`biome.json`/`tsconfig.json`.

Four couplings remain, all outside `src/`:

1. **HIGH** — `scripts/check-file-length.ts:22-31` hard-codes seven audit output
   folder names in a shipped verification script; this was *introduced* by the
   prior remediation of the baseline coupling.
2. **MEDIUM** — `lat.md/environmental-systems.md:35` links a domain doc directly
   to audit output `[[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]]`
   (missed by the prior audit).
3. **MEDIUM** — audit-lineage naming persists across ~14 test files and several
   docstrings/`describe` blocks; partial rewording observed, but not complete.
4. **MEDIUM** — the sanctioned readiness concept docs (`lat.md/agent-readiness.md`,
   `lat.md/testing-readiness.md`) still embed many literal audit/prompt folder
   paths even though the specific broken link and two non-readiness doc pointers
   were fixed.

## Method / grounding

Grounding read the non-test `lat.md/` graph (notably `lat.md/lat.md:62-63`,
`lat.md/navigation.md`, `lat.md/architecture.md`, the two readiness docs, and
`lat.md/scripts-and-tooling.md`) plus root `README.md` and `CONTRIBUTING.md`.
`lat.md/tests/**`, `lat.md/.cache/**`, `plans/**` and `deferred/**` were excluded
as design sources. All findings are based on exact `file:line` citations obtained
with the Read/Grep/Glob tools; the permitted `lat_*` helpers returned no matching
sections in this environment, so direct reads were used. No `bun`, test runner,
docs generator, benchmark, `lat check`, or shell grep was executed.
