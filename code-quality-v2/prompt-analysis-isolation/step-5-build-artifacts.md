# Step 5 — Check build artifacts (static inspection only)

No generator, doc build, or benchmark was executed per operator instruction; all
statements below come from reading files and static tool searches.

## Generated API / tool surfaces

- **`src/farmbench/api-manifest.json`** — the Grep for the full audit-folder
  alternation over `src/**` returned "No files found"; because the manifest is
  under `src/`, it contains **zero** prompt-folder or audit-output-folder
  references. The `scenario` hits in `src/farmbench/runner/scenario-library.ts`
  are benchmark concepts (C-01), not audit references. No regeneration needed.
- **`docs/reference/tools.json`** and `docs/reference/tools/*.json` — the Grep
  over `docs/**` returned "No files found" for audit-folder patterns. These files
  appear in `scripts/file-size-baseline.json:2-12` as legitimate baselined
  oversized artifacts; none of those baseline entries names an audit folder.
- **`src/farmbench/tools/input-schema-fallbacks.json`** — under `src/`, covered by
  the same zero-result search.

## Operational config surfaces

- **`scripts/file-size-baseline.json`** — read in full: 23 entries, lines 2-24,
  all under `docs/reference/**` (`:2-12`) or `src/**` (`:13-24`). The two
  `agent-extra-readiness/.../probe-seed1.json|raw.txt` entries that the prior
  audit flagged at lines 2-3 are **gone** — that part of prior F-01 is fixed.
  However, the coupling was relocated into `scripts/check-file-length.ts:22-31`
  (this audit's F-01, HIGH).
- **`release-manifest.json`** — scoped Grep returned "No files found"; clean.
- **`package.json`** — scoped Grep returned "No files found"; clean. Relevant
  generator gates are declared at `package.json:16` (`file-size`),
  `:29` (`docs` → typedoc), `:30` (`docs:tools`),
  `:47-48` (`api:manifest` / `api:check`). None embeds an audit path.
- **`biome.json`, `tsconfig.json`** — scoped Greps returned "No files found";
  clean.
- **`.gitignore:18`** (`/agent-readiness`) — the only audit folder name in a
  root config; classified C-12 (out of explicit scope, LOW) and repurposed as the
  proposed single exclusion registry in step 3 §3.1.

## Docs tooling

`scripts/docs_tools.ts` (referenced by `package.json:30`) and
`scripts/generate-api-manifest.ts` (`package.json:47-48`) were not run, but the
files they generate (`docs/reference/**`, `src/farmbench/api-manifest.json`) were
statically searched and are clean. No generated file contains a prompt-folder or
audit-output path, so no generator change is proposed.

## Out-of-scope generated/instruction files

`lat.md/.cache/**`, generated `lat-md` instruction files, `node_modules/`, and
the prompt/audit output folders themselves were not inspected or modified, per
the prompt's scope guardrails and the operator's analysis-only rule.
