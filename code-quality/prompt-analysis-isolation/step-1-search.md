# Step 1 — Search

## Scope

Searched the production and documentation surfaces named by the spec:

| Area | Paths | Included |
|---|---|---|
| Runtime code | `src/**` | `.ts`, `.json`, `.md` (including `src/farmbench/api-manifest.json` and module `README.md` files) |
| Scripts / tooling | `scripts/**` | `.ts`, `.json` (including baselines) |
| Tests | `tests/**` | `.ts` |
| Docs | `docs/**` | `.json`, `.md` |
| Root docs | `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md` | — |
| Config | `package.json`, `biome.json`, `tsconfig.json`, `.gitignore` | — |
| Knowledge graph | `lat.md/**` **except** `lat.md/tests/**` and `lat.md/.cache/**` | `.md` |

Excluded as sources of truth (per spec): `plans/`, `deferred/`, `lat.md/tests/**`,
`lat.md/.cache/**`. The prompt folders, audit output folders, `code-quality-prompts/`,
and other agents' `code-quality/<focus>/` folders were searched only to understand
what a reference *points at*; they were never edited and are not "production paths"
for the final grep.

## Patterns

Exact audit-folder / prompt-family patterns from §3.1:

```
prompts/ | testing_prompts/ | environmental-prompts/ | sales-prompts/ |
agent-readiness/ | agent-sales-readiness/ | testing-readiness/ |
agent-readiness-v2 | agent-readiness-v3 | agent-extra-readiness |
agent-environmental-readiness | extra-prompts
```

Broad confirmation patterns: `prompt`, `readiness`, `audit`, `scenario`
(case-insensitive).

**Tooling note:** `rg` is not installed in this environment. First-pass greps that
used it were false negatives; all results below come from the `grep` tool and
`grep -rnE` via bash. `bun` is at `/workspace/.tools/bun1314/bin/bun` (pinned
1.3.14), not on `PATH`.

## Raw results — exact audit-folder patterns

### `src/**` — 0 matches

No import, path constant, string literal, comment, or tool description in runtime
code names a prompt folder or an audit output folder. `grep -rnE` over `src`
with the full pattern returned `(none)`.

### `scripts/**` — 2 matches, 1 file

```
scripts/file-size-baseline.json:2:  "agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json": 1558,
scripts/file-size-baseline.json:3:  "agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.raw.txt": 1560,
```

### `tests/**` — 9 content matches across 8 files (plus more audit-named filenames)

```
tests/unit/agent-readiness-crossfile.test.ts:1: /** Cross-file agent-readiness-v2 regression tests for wave 3 fixes. */
tests/unit/agent-readiness-v2-crossfile.test.ts:1: /** Focused cross-file regressions for the agent-readiness-v2 remaining fixes. */
tests/unit/agent-readiness-wave-c.test.ts:1: /** Regressions for the wave-C agent-readiness fixes (water, scripted sale, regrade, postharvest, root units). */
tests/unit/agent-readiness-wave-c.test.ts:11: describe('wave-C agent-readiness fixes', () => {
tests/unit/agent-readiness-wave-h.test.ts:1: /** Focused regressions for the agent-readiness-v2 wave-H fixes. */
tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1: /** Cross-file agent-readiness-v2 regression coverage for engine seams. */
tests/unit/engine/agent-readiness-wave-g.test.ts:1: /** Wave G livestock/apiary agent-readiness regression tests. */
tests/unit/engine/wave-e-agent-readiness.test.ts:1: /** Wave-E agent-readiness regression tests: amendment N rate and forage economics. */
tests/unit/engine/wave-i-certifications-programs.test.ts:1: /** Wave I agent-readiness fixes: certifications, programs, ecosystem, upkeep and ancillary income. */
```

Additional audit-lineage test filenames whose first line does not repeat the token:
`tests/unit/agent-readiness-v2-crew-solo.test.ts`,
`tests/unit/agent-readiness-v2-p2-crossfile.test.ts`,
`tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts`,
`tests/unit/engine/insurance-readiness-fixes.test.ts`,
`tests/unit/engine/p2-environmental-observability.test.ts`,
`tests/unit/engine/w8-environmental-readiness.test.ts`,
plus the `wave-a..wave-i` families across `tests/unit/{engine,tools,runner,scoring}/`.

### `docs/**`, `README.md`, `CONTRIBUTING.md` — 0 matches

### `CHANGELOG.md` — 3 informational matches

Lines 22, 24, 25 record the historical `agent-readiness-v2` remediation pass and
the `tests/unit/agent-readiness-*` regression suites. Release history, not runtime
coupling; see classification.

### `lat.md/**` (non-test) — many references in the sanctioned readiness docs, 3 out-of-place

Sanctioned concept homes (`agent-readiness.md`, `testing-readiness.md`, and the
`lat.md/lat.md` index) are listed in step 2 and are retained by design. The three
out-of-place references are:

```
lat.md/agent-readiness.md:49: [[prompts/environmental-prompts/README.md]]   (BROKEN link)
lat.md/scheduler.md:69:       [[agent-readiness/large-crew-multi-foreman-farmer/findings-and-fixes.md]]
lat.md/crop-operations.md:51:  `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`
```

`lat check` confirms the first is broken; the other two resolve because those
audit output folders exist.

## Raw results — broad patterns

| Pattern | `src` | `scripts` | `tests` | `docs` | Interpretation |
|---|---|---|---|---|---|
| `prompt` (case-ins.) | ~120 lines | few | several | 0 | All `src` hits are provider prompt construction, prompt fingerprints, prompt parity, perturbation profiles, and prompt-only conduct stances (`src/farmbench/providers/prompt.ts`, `session.ts`, `runner/perturbation.ts`, `validity/disclosure.ts`, etc.). No audit-prompt-folder reference. |
| `scenario` (case-ins.) | 330 | 59 | 291 | 28 | Benchmark domain concept: `src/farmbench/runner/scenario-library.ts#SCENARIOS`, `src/farmbench/engine/scenario.ts#buildStartingState`, opening scenarios, sales-mechanic scenarios, `scenarioFamily`/`scenarioSeedSet` in the API manifest, `human-baseline` curriculum scenarios. No audit-folder reference. |
| `audit` (case-ins.) | ~20 | many | many | 0 | Domain/tooling concepts: `buildRunNavAudit`, `auditChecklist`, `auditSecurity`, `stewardshipAudit`, "audit trail" for work orders, "preserved for audit" attempts. No audit-output-folder path. |
| `readiness` (case-ins.) | 1 | 0 | ~12 | 0 | Mostly domain predicates (`derived split readiness`, `readiness floor`, `breeding readiness`). The audit-lineage subset is the test-file family above. |

Representative legitimate hits: `src/farmbench/core/canonical.ts:176`
("prompts, transcripts, bundles, or leaderboards"), `src/farmbench/runner/perturbation.ts:36`
("Canonical prompts, tool names and arguments."), `src/farmbench/api-manifest.json:859-860`
(`scenarioFamily`, `scenarioSeedSet`), `src/farmbench/runner/README.md:22`
(`scenario-library.ts`).

## Count summary (final production-path grep)

```
src      0 files with audit-folder references
scripts  1 file  (file-size-baseline.json)
tests    8 files (audit-family names/docstrings)
docs     0 files
```
