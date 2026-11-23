# Step 6 — Validation

All commands were read-only with respect to repository files. Environment:
Bun 1.3.14 (pinned binary `/workspace/.tools/bun1314/bin/bun`), Linux x64.
`bun`, `lat`, and `rg` are not on `PATH`; `lat check` was run both through the
provided `lat_check` tool (result: "Check failed") and through the lat.md npm CLI
entry to obtain the detailed error list below.

## 6.1 `bun run check` — **FAIL** (pre-existing test failure + harness timeout)

First attempt failed before the aggregate gate because git rejected the workspace
at the OS level; this is an **environment** issue, not a code finding:

```
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
...
error: Command failed: git ls-files -z --cached --others --exclude-standard
error: script "file-size" exited with code 1
```

Retry with a transient env (`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory
GIT_CONFIG_VALUE_0=/workspace/farmer-bench`) — no repo file or config changed.
All gates up to `bun test` then passed (key output):

```
$ biome check src tests scripts
Checked 1183 files in 3s. No fixes applied.
Found 295 warnings. Found 1 info.          # warnings are non-blocking (noShadow etc.)
$ bun run scripts/check-file-length.ts
Checked 6315 files against the 1500-line limit (11 baselined oversized files)
$ bun run scripts/check-function-length.ts
Function-length gate passed (574 files, 0 ratcheted exceptions).
$ bun run scripts/check-architecture.ts
Architecture boundaries passed (281 engine file(s)).
$ bun run scripts/check-orphan-modules.ts
Orphan-module check passed (281 engine files).
$ bun run scripts/check-unused-exports.ts
Checked 244 accepted unused exports (5 removed; run --update)
$ bun run scripts/check-floating-promises.ts
No floating promises found
$ bun run scripts/check-import-cycles.ts
No runtime import cycles found
$ bun run farmbench catalog check        -> catalogHash 55ee8970…, ok
$ bun run scripts/realities_matrix.ts --check
Realities matrix is current (211 entries).
$ bun run scripts/checklist-audit.ts
Plan 14 checklist coverage: 65/65 items / 65/65 tool+mechanic
$ bun run scripts/check-security.ts
Security audit passed: 1616 files, 11 direct dependencies, 10 non-blocking finding(s).
$ bun run scripts/methodology-check.ts    -> pass:true, 6 checks
$ bun run scripts/generate-api-manifest.ts --check
public API manifest matches 1000 exports
$ bun run scripts/release-check.ts
Release check passed.
$ bun run scripts/check-reference-year.ts
Reference year verified (3 seeds, 1 fields, 12 scenarios).
$ bun test
```

Then `bun test` exposed the pre-existing failure and the harness killed the run
at the 15-minute wall clock:

```
tests/unit/agent-readiness-v2-crossfile.test.ts:56
Expected: "manage_bees"   Received: "send_to_processing"
(fail) HF-5/HF-14 apiary observation > apiary slice, alerts and bees lever reach get_observation
error: script "check" was terminated by signal SIGTERM (Polite quit request)
```

`bun run check` therefore **fails today for reasons unrelated to audit-folder
references**; none of the proposed isolation edits touch this assertion.

## 6.2 `bun test` (targeted confirmation) — **FAIL** (same pre-existing assertion)

```
/workspace/.tools/bun1314/bin/bun test tests/unit/agent-readiness-v2-crossfile.test.ts
bun test v1.3.14 (0d9b296a)
 51 | miteLevel: 0.9,
 56 | expect(observation.opportunities?.[0]?.tool).toBe('manage_bees');
Expected: "manage_bees"  Received: "send_to_processing"
 12 pass / 1 fail / 55 expect() calls / Ran 13 tests across 1 file. [1.63s]
```

Deterministic reproduction of the failure seen inside `bun run check`. The full
suite was not re-run separately because it was already invoked by `bun run check`
and timed out; `bun run check` output is the full-suite evidence.

## 6.3 `lat check` — **FAIL** (14 errors; 1 on-topic, 13 pre-existing/unrelated)

```
- lat.md/agent-readiness.md:49: broken link [[prompts/environmental-prompts/README.md]]
    — repository file or directory "prompts/environmental-prompts/README.md" not found
- lat.md/machinery-labor.md:29: broken [[...#resignationRisk]] / [[...#moraleBand]]
- lat.md/tool-domains.md:47: broken [[...#manageBeesStorage]]
- lat.md/weather.md:29: broken [[...#COMPOUND_DISASTER_CAMPAIGNS]],
    [[...#compoundDisasterSchedule]], [[...#activeCompoundDisasters]]
- tests/unit/engine/w6-livestock-environment.test.ts:41: @lat [[unit-engine#Livestock environmental seams]] no section
- tests/unit/engine/wave-i-certifications-programs.test.ts:46,257,444:
    @lat [[unit-engine#...#wave I certification and program fixes]] etc. no matching section (3 errors)
- tests/unit/tools/p0-land-integrity.test.ts:106: @lat [[unit-tools#...#p0 land integrity]] no section
- lat.md/agent-readiness.md:63: leading paragraph 489 chars (max 250)
- lat.md/tests/unit-engine.md:1915: leading paragraph 321 chars (max 250)
14 errors found
```

The **only** error about a prompt/audit folder is line 1 — finding F-02. Three of
the errors (the `wave I` backlinks) corroborate F-05. The remaining 10 are
pre-existing issues in unrelated symbols/test specs and are deliberately not
"fixed" by this analysis pass. The `lat_check` MCP tool reported only
"Check failed" without detail; the CLI invocation above supplied the evidence.

## 6.4 Docs generator — **inspection only (pass, no files written)**

`bun run docs` / `bun run docs:tools` were not executed in writing mode. Source
inspection (`scripts/docs_tools.ts:1-129`) plus committed outputs (`docs/reference/tools/**`,
`src/farmbench/api-manifest.json`) show zero audit paths and no generator code
that scans audit folders. See step 5.

## 6.5 Final grep — audit-folder references remaining in production paths

Command (audit-folder family names, with and without trailing slash):

```
grep -rnE 'agent-readiness|agent-sales-readiness|testing-readiness|agent-extra-readiness|agent-environmental-readiness|testing_prompts|environmental-prompts|sales-prompts|extra-prompts|prompts/' \
  src scripts tests docs README.md CONTRIBUTING.md CHANGELOG.md package.json biome.json tsconfig.json
```

Result — **not zero**, because this is an analysis-only pass; every remaining hit
maps to a proposed fix:

```
scripts/file-size-baseline.json:2   agent-extra-readiness/.../probe-seed1.json        -> F-01
scripts/file-size-baseline.json:3   agent-extra-readiness/.../probe-seed1.raw.txt     -> F-01
tests/unit/agent-readiness-crossfile.test.ts:1                                      -> F-05
tests/unit/agent-readiness-v2-crossfile.test.ts:1                                    -> F-05
tests/unit/agent-readiness-wave-c.test.ts:1,11                                       -> F-05
tests/unit/agent-readiness-wave-h.test.ts:1                                          -> F-05
tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1                              -> F-05
tests/unit/engine/agent-readiness-wave-g.test.ts:1                                    -> F-05
tests/unit/engine/wave-e-agent-readiness.test.ts:1                                    -> F-05
tests/unit/engine/wave-i-certifications-programs.test.ts:1                            -> F-05
CHANGELOG.md:22,24,25                                                                -> F-06 (keep: history)
```

Plus `lat.md/` (searched separately, non-test docs only): F-02, F-03, F-04.

Per-area counts: `src` **0**, `scripts` **1 file**, `tests` **8 files**, `docs`
**0**. After applying F-01–F-05, the production-path grep would be clean apart
from the intentionally retained `CHANGELOG.md` historical record.

## Validation summary

| Check | Result | On-topic blocker? |
|---|---|---|
| `bun run check` | FAIL (pre-test gates pass; 1 unit-test failure + 15 min timeout) | No |
| `bun test` (targeted) | FAIL: 12 pass / 1 fail at `agent-readiness-v2-crossfile.test.ts:56` | No |
| `lat check` | FAIL: 14 errors; one is `lat.md/agent-readiness.md:49` prompt-folder broken link | **Yes (F-02)** |
| docs generator | Pass by inspection; no audit paths | No |
| final production grep | 14 production-path lines (2 baseline + 9 test + 3 CHANGELOG) + 3 non-test `lat.md/` lines remain, all documented with proposed fixes | Yes (F-01–F-05) |
