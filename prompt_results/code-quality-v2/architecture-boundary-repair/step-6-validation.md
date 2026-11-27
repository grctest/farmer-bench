# Step 6 — Validation (intended, NOT executed)

**Command-based validation was intentionally skipped per operator instruction.** No `bun`, test, gate, benchmark, CLI, or `lat check` command was run for this audit. All findings are derived solely from reading source and docs with Read/Grep/Glob and the fast `lat_*` tools. Accordingly, no gate output, test output, or `lat check` output is attached as evidence; the evidence in this folder is exact `file:line` citations.

The fast `lat_*` lookups available in this environment (`lat_locate` for `Module layers` and `Cycle-free module graph`, `lat_refs` for `architecture`) returned no sections/references, so no Lat-derived evidence is claimed either.

## Gates the implementer should run after applying (not run here)

| Gate | Script / spec | Expected result after the proposed fixes |
|---|---|---|
| `arch` | `scripts/check-architecture.ts` (engine-only today, `:114-135`; full table after proposal 3.7) | Passes; E-01–E-12 eliminated or rehomed to leaves; TODO at `:13-17` removed. |
| `cycles` | `scripts/check-import-cycles.ts` (`:87-105` already sees dynamic imports) | "No runtime import cycles found"; E-12 now edges to a leaf with no back-edge. |
| `orphans` | `scripts/check-orphan-modules.ts` (`:14` covers all five layers) | Passes; new leaves are consumed by their repointed callers; documented exemptions at `:26-30,65,70` unchanged. |
| `types` | `tsconfig.json:25` include set | `tsc --noEmit` passes; public type unions in `public/engine.ts:159,174` and `public/engine-core.ts:190,193` unchanged. |
| `api:barrels` / `api:check` | `scripts/check-api-barrels.ts`, `src/farmbench/api-manifest.json` | Export sets unchanged via owner re-exports (see `step-4-preserve-contracts.md`). |
| `unit` architecture test | `tests/unit/architecture.test.ts` (`:15` engine glob widened after proposal 3.7) | Passes with the same shared helper imported at `:3-9`. |
| `golden` / `reference:check` | `tests/golden`, `scripts/check-reference-year.ts` | Hashes/NAVs unchanged: no physics, ordering, draw, or serialization change. |
| `lat check` | knowledge graph | Passes after the backlink/wiki-link moves in `step-5-update-documentation.md`. |

## Evidence limitation

Because no commands were executed, this audit cannot claim that gates are currently green, that golden hashes match fixtures, or that `lat check` passes. It also cannot supply the command-output attachments requested by section 6 of the prompt. Those remain verification steps for the later implementation request; the source-read evidence in `step-1-collect-violations.md` and `findings-and-fixes.md` is the basis for all conclusions here.
