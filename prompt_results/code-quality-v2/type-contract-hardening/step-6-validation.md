# Step 6 — Validation

## 6.1 Command-based validation was intentionally skipped

**Per operator instruction, no command-based validation was run.** This includes
`bun`, `bun test`, `bun run check`, `bun run types`, `bun run lint`,
benchmarks, coverage, and any scripted checker. No command was executed to make
a gate pass, and no repository file was modified. Consequently this audit has
**no captured command output** to attach as evidence; the prompt's request to
attach `bun run types` / `bun run check` / `bun test` output is superseded by
the operator's analysis-only / no-validation override.

All findings in this folder are derived solely from reading source and docs
with the Read, Grep, and Glob tools (plus the fast `lat_*` lookup tools), and
each carries a `file:line` citation that can be re-checked by a reader.

## 6.2 What the gates *would* enforce (from reading config/docs only)

`package.json:15` defines `check` as the chain:
`lint` → `file-size` → `function-size` → `types` → `arch` → `orphans` →
`unused-exports` → `floating-promises` → `cycles` → `catalog` →
`realities:check` → `checklist:check` → `security` → `methodology:check` →
`api:check` → `api:barrels` → `release-check` → `reference:check` → `test`.

Relevant to this focus:

| Script | Definition | Relevance |
|---|---|---|
| `types` | `tsc --noEmit` (`package.json:18`) | Enforces the strict flags in `tsconfig.json:8-23` (including `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`); would surface any newly introduced `any`/`!` misuse that is not cast away. |
| `lint` | `biome check src tests scripts` (`package.json:17`) | Style/static diagnostics; prior audit saw warnings only. |
| `test` | `bun test` (`package.json:24`) | Runs the compiled-away `expect-type` blocks at runtime as no-ops but relies on `tsc` for their assertions; a revert of a contract block to `any` would only be caught by `types`. |
| `check` (aggregate) | `package.json:15` | Also runs architecture/cycle/size gates that constrain where a proposed shared guard module could live (see `lat.md/design-decisions.md:55-59`: leaf modules, type-only imports excluded from cycles). |
| `reference:check` | `package.json:32` | Pins golden NAVs/hashes — the regression guard for any runtime-affecting fix (notably TCH-03 envelope refactoring and any reordering in TCH-08). |

`README.md:48` and `CONTRIBUTING.md:13-14` document the same chain and note
these commands do not invoke model providers.

## 6.3 Why this is safe for an analysis-only deliverable

Every proposed fix in `findings-and-fixes.md` is text-only and was chosen to be
runtime-neutral where possible:

- TCH-01 / TCH-09 (error extraction) — behavior-identical substitution; no
  runtime change.
- TCH-02 / TCH-04 / TCH-05 / TCH-06 / TCH-07 / TCH-08 / TCH-10 — type-level or
  guard-level tightening; must be re-verified with `types` + golden/reference
  checks after implementation.
- TCH-03 (envelope factory) — the only fix with a real runtime-shape surface;
  explicitly flagged to require golden/no-op and `reference:check` regression
  after implementation.

## 6.4 Required validation at implementation time (not performed here)

When the operator authorizes implementation, the following must be run in a
healthy environment and treated as acceptance evidence, per `CONTRIBUTING.md:21-29`:

1. `bun run types` — must pass with the strict flags unchanged (do not loosen
   `tsconfig.json`).
2. `bun run lint` — no new errors.
3. `bun run check` — full chain including `arch`, `cycles`, `reference:check`.
4. `bun test` — full suite; confirm no golden hash drift.
5. `lat check` — confirm all `@lat:` backlinks and spec coverage remain valid
   (the fast `lat_*` lookup tools were used for navigation here; the full check
   was not run).

Until those are run by an authorized implementation step, the findings in this
folder remain **proposals**, not verified fixes.
