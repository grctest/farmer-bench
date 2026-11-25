# Step 1 — Search

## Scope and method

Searched the product surfaces named by the prompt (`src/`, `scripts/`, `tests/`,
root `README.md`, `lat.md/`) plus adjacent shipped/operational surfaces
(`docs/`, root `CONTRIBUTING.md`, `CHANGELOG.md`, `package.json`, `biome.json`,
`tsconfig.json`, `.gitignore`, `release-manifest.json`). Tools used: **Grep** and
**Glob** with `path`/`include` scoping, and **Read** for exact line confirmation.
No shell grep, `bun`, or other command was run.

Two pattern families were used:

- **Audit-folder / output-file patterns** (the isolation target):
  `agent-readiness`, `agent-sales-readiness`, `testing-readiness`,
  `agent-extra-readiness`, `agent-environmental-readiness`, `testing_prompts`,
  `environmental-prompts`, `sales-prompts`, `extra-prompts`, `prompts/`,
  `findings-and-fixes`.
- **Domain concept patterns** (for classification): `scenario`, `audit`,
  `readiness`, `prompt`.

## Static results by area

Per the operator resource rule these are **static Grep/Glob tool results**, not
the output of a shell `grep -rnE`; the live final grep was intentionally skipped
(see [step-6-validation.md](step-6-validation.md)).

| Area | Audit-folder pattern hits | Notes |
|---|---|---|
| `src/**` | **0 files** | Grep for the full audit-folder alternation returned "No files found". Includes `src/farmbench/api-manifest.json`. |
| `scripts/**` | **1 file / 7 lines** | `scripts/check-file-length.ts:24-30` (seven folder literals) plus the comment at `:22`. No other script matched. |
| `tests/**` | **9 first-line docstrings + filename lineage** | `agent-readiness-wave-h.test.ts:1`; `agent-readiness-wave-c.test.ts:1,11`; `agent-readiness-v2-crossfile.test.ts:1`; `agent-readiness-crossfile.test.ts:1`; `engine/agent-readiness-wave-g.test.ts:1`; `engine/agent-readiness-v2-crossfile.test.ts:1`; `engine/wave-i-certifications-programs.test.ts:1`; `engine/wave-e-agent-readiness.test.ts:1`. Glob found 14 `tests/**/*readiness*.ts` files and 14 `tests/**/wave-*.ts` files. |
| `docs/**` | **0 files** | No audit/prompt folder reference in generated or hand-written docs. |
| root `README.md` | **0** | Read in full (52 lines); no audit/prompt folder path. |
| root `CONTRIBUTING.md` | **0** | Read in full (69 lines); no audit/prompt folder path. |
| `package.json`, `biome.json`, `tsconfig.json` | **0** | Scoped Greps returned "No files found" for each. |
| `release-manifest.json` | **0** | Scoped Grep returned "No files found". |
| `.gitignore` | **1 line** | `.gitignore:18` = `/agent-readiness` (concrete audit output folder path). |
| `CHANGELOG.md` | **3 lines** | `CHANGELOG.md:23,25,26` (`agent-readiness-v2`, `tests/unit/agent-readiness-*`). Historical release notes. |
| `lat.md/**` (non-test) | **readiness concept docs + one domain doc** | `lat.md/agent-readiness.md` (many), `lat.md/testing-readiness.md:5,17`, `lat.md/environmental-systems.md:35`, `lat.md/validity-evidence.md:19` (concept link), `lat.md/lat.md:62-63` (concept links), `lat.md/code-quality-improvements.md:3` (generic mention). |

## Notable raw hits (exact citations)

```
scripts/check-file-length.ts:22  /** Prompt/agent audit output is generated analysis, not shippable source. */
scripts/check-file-length.ts:24  'agent-readiness/',
scripts/check-file-length.ts:25  'agent-readiness-v2/',
scripts/check-file-length.ts:26  'agent-readiness-v3/',
scripts/check-file-length.ts:27  'agent-sales-readiness/',
scripts/check-file-length.ts:28  'agent-environmental-readiness/',
scripts/check-file-length.ts:29  'agent-extra-readiness/',
scripts/check-file-length.ts:30  'testing-readiness/',
```

```
lat.md/environmental-systems.md:35  ... Readiness audits and their priority order remain in
                                    [[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]].
lat.md/agent-readiness.md:3         Persona-scoped readiness audits live under [[agent-readiness]] ...
lat.md/agent-readiness.md:21        ... regression suites under `tests/unit/agent-readiness-*.test.ts` ...
lat.md/agent-readiness.md:55        ... audited in `agent-environmental-readiness/` ...
lat.md/agent-readiness.md:61        ... indexed in [[sales-prompts/README.md]] ... audited into [[agent-sales-readiness]] ...
lat.md/agent-readiness.md:67        ... indexed in [[extra-prompts/README.md]] ... audited into [[agent-extra-readiness]] ...
lat.md/agent-readiness.md:81        Results target `agent-readiness-v4/<scenario>/` folders ...
lat.md/agent-readiness.md:115       ... lives in `agent-readiness/crops-only-farmer/findings-and-fixes.md`.
lat.md/testing-readiness.md:5       ... audits in [[testing-readiness/README.md]] follow the prompts in [[testing_prompts/README.md]] ...
lat.md/testing-readiness.md:17      ... cross-checked against [[agent-readiness-v2/README.md]] ...
.gitignore:18                       /agent-readiness
CHANGELOG.md:23,25,26               (historical release notes)
```

## `scenario` hits (concept pattern)

`src/farmbench/core/rng.ts:20` (RNG stream label), `src/farmbench/runner/scenario-library.ts`
(e.g. `:1,30,48,52,57,66,463,467,524-577`: scenario library, scenario families,
loader validation), `src/farmbench/runner/results.ts:149` (`scenarioId` field),
`src/farmbench/runner/run-provenance.ts:2,34`, `src/farmbench/runner/personas.ts:21`,
`src/farmbench/{README.md,season/README.md,runner/README.md}` (module indexes).
All are the benchmark's **scenario** concept, not a prompt/output folder reference;
classified as legitimate in [step-2-classification.md](step-2-classification.md).

## Cross-check against the prior audit (light only)

The prior `code-quality/prompt-analysis-isolation/` report was consulted only as
a cross-check. Its claims were re-verified against current source:

- Prior F-02/F-03/F-04 (**fixed**): `lat.md/agent-readiness.md:49`,
  `lat.md/scheduler.md:69` and `lat.md/crop-operations.md:51` no longer contain
  the flagged prompt/audit links.
- Prior F-01 (**partially fixed / regressed**): `scripts/file-size-baseline.json`
  is now clean (23 entries, all `docs/reference/**` and `src/**`), but the
  proposed skip-list was added to `scripts/check-file-length.ts` and now leaks
  audit names into production tooling.
- Prior F-05 (**partially fixed**): the three `wave I` `@lat:` backlinks now have
  real targets at `lat.md/tests/unit-engine.md:3073,3079,3085`; test naming
  lineage remains (some docstrings reworded, e.g.
  `tests/unit/agent-readiness-v2-crew-solo.test.ts:1`).
- The prior audit **missed** `lat.md/environmental-systems.md:35` (this audit's
  F-02 below).
