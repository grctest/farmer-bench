# Step 5 — Check build artifacts (read-only inspection)

## Generated / operational surfaces inspected

| Artifact | How checked | Result |
|---|---|---|
| `src/farmbench/api-manifest.json` | `grep -nE 'agent-readiness\|testing-readiness\|sales-readiness\|prompts\|environmental\|testing_prompts\|audit'` | **Clean** — 0 matches. It does contain legitimate `scenarioFamily`, `scenarioSeedSet`, `PROMPT_TEMPLATE_HASH`, `buildDayPrompt`, `promptFingerprint`, `stancePromptLine` symbols (lines 135-136, 293, 355, 768, 859-860, 910), all provider/benchmark domain exports. `api:check` reports "public API manifest matches 1000 exports". |
| `docs/reference/tools/**` (generated tool schema shards) and `docs/reference/tools.json` | `grep -rnEi 'agent-readiness\|testing-readiness\|sales-readiness\|prompts/\|testing_prompts\|environmental-prompts\|audit output'` over `docs/` | **Clean** — 0 matches. |
| `docs/` as a whole | same grep | **Clean** — 0 matches. |
| `scripts/docs_tools.ts` (tool-doc generator) | Read `scripts/docs_tools.ts:1-129` | Generator reads only `listTools()` / `exportToolSchemas()` from `src/farmbench/tools/registry.ts` (lines 9-11) and writes `docs/reference/tools` (line 33). It performs **no** filesystem scan of prompt or audit folders, so generated tool docs cannot inherit audit paths. |
| `package.json` `docs` / `docs:tools` scripts | Read `package.json` | `docs` = `typedoc --out docs/api src/farmbench/index.ts`; `docs:tools` = `bun run scripts/docs_tools.ts`. Both are source-driven. `docs/api` is gitignored and was **not generated** during this audit (would create files). |
| `scripts/generate-api-manifest.ts` | `api:check` output in `bun run check` | Manifest matches current exports; no audit symbols present. |
| `scripts/check-file-length.ts` + `scripts/file-size-baseline.json` | Read source lines 1-88 and baseline lines 1-11; ran `bun run scripts/check-file-length.ts` with transient git safe.directory env | **NOT clean** — the baseline embeds two `agent-extra-readiness/.../probe-seed1*` paths (lines 2-3). Gate passes today ("Checked 6323 files against the 1500-line limit (11 baselined oversized files)") because those files are tracked: `git ls-files --cached --others --exclude-standard` confirms both. This is finding F-01; the proposed fix is in step 3.1. |
| `scripts/unused-exports-baseline.json` | `unused-exports` gate in `bun run check` | Gate passed; no audit path reported. (Other audits cite a line-16 entry; no audit-folder reference was found in the current file by the exact-pattern grep.) |
| `scripts/file-size-baseline.json` non-audit entries | read file | 9 legitimate entries (`docs/reference/tools.json`, `src/farmbench/catalog/source-register.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/validity/calibration.ts`) — untouched by the proposal. |

## Conclusion

Generated documentation and the public API manifest do **not** embed audit paths.
The only build/tooling artifact that does is the file-size baseline, and it is a
*gate input* rather than generated output; its two audit entries are exactly the
coupling that F-01 removes.

No generator was executed in a writing mode. `bun run docs` / `bun run docs:tools`
were deliberately not run because they create/refresh files under `docs/`;
source inspection plus the clean committed outputs provide equivalent evidence
without modifying the repository.
