# Step 6 — Validation

Read-only validation evidence gathered during this audit. Every command below was
run from `/workspace/farmer-bench` and none modified repository files. `bun` at
`/workspace/.tools/bun` reports 1.4.4; `/workspace/.tools/bun1314/bin/bun` reports
1.3.14 (the README's required line). The 1.4.4 binary crashed on the invariant
suite, so validation results use 1.3.14 where noted.

## 6.1 Passing checks

| Command | Result | Key output |
|---|---|---|
| `bun run types` | **PASS** (exit 0) | `$ tsc --noEmit` — no diagnostics. |
| `bun run golden` | **PASS** (exit 0) | `bun test v1.3.14 … 5 pass / 0 fail / 9 expect() calls / 2 files / 6.05s`. Covers all 1,460 phase hashes (`tests/golden/noop-run.test.ts:39-65`). |
| `bun run reference:check` | **PASS** (exit 0) | `Reference year verified (3 seeds, 1 fields, 12 scenarios).` |
| `bun run cycles` | **PASS** (exit 0) | `No runtime import cycles found`. |
| `bun run arch` | **PASS** (exit 0) | `Architecture boundaries passed (281 engine file(s)).` |
| `bun run catalog` | **PASS** (exit 0) | `catalogHash: 55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca`. |
| `bun test tests/unit/engine/invariants.test.ts` (bun 1.3.14) | **PASS** (exit 0) | `7 pass / 0 fail / 7 expect() calls / 1379ms`. |
| `bun test tests/unit/engine/state-immutability.test.ts tests/unit/engine/facade.test.ts tests/unit/engine/observe-cache.test.ts` (bun 1.3.14) | **PASS** (exit 0) | `10 pass / 0 fail / 27 expect() calls / 2.16s`. Includes the deep-freeze tick test, nav/snapshot identity test, and observation-cache identity test. |

No live model provider or seed-dependent CLI run was invoked. No `Golden-Update:
true` trailer or `CHANGELOG.md` edit was made, because nothing in tests/golden was
changed.

## 6.2 Canonical-encoder probe

Read-only one-liner to establish the defect class in [step-3](step-3-preserve-canonical-shape.md):

```
$ bun -e "import { canonicalStringify } from './src/farmbench/core/canonical.ts';
          canonicalStringify({ a: 1, b: undefined })"
THROWS: Canonical JSON does not allow values of type undefined
```

This confirms that the `undefined`-valued fields at
`engine/livestock-tick.ts:1175` and `engine/poultry.ts:431-432` would break
`stateHash()` if their branches were reached — they are not a mere hash-value
difference.

## 6.3 Environmental blockers (not attributable to the audit)

- `bun run check` (bun 1.3.14) **FAIL** at step `file-size` (exit 1):
  `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`
  from `git ls-files` inside `scripts/check-file-length.ts:21`. Preceding `lint`
  step completed with `Checked 1183 files … Found 295 warnings. Found 1 info.`
  (warnings only, exit 0). This is a sandbox git-ownership condition, not a code
  failure; the `lat-md` audit recorded the same environment symptom.
- Re-running the full `check` with a read-only `GIT_CONFIG_*` `safe.directory`
  override made no output within 300 s and was terminated by the tool timeout;
  the comprehensive test suite was not completed. No repo config was changed.
- `bun test tests/unit/engine/invariants.test.ts` under bun **1.4.4** crashed the
  runtime: `panic(main thread): abort() called … oh no: Bun has crashed`, exit 134.
  The identical suite under bun 1.3.14 passed (§6.1). Treat 1.4.4 crash as an
  environment artifact.
- `lat check` via the Lat MCP tool returned `Check failed` with no diagnostic
  detail; no `lat` CLI binary is installed in the environment. The tool was
  invoked **before** any deliverable file was created, so the failure is
  pre-existing and not caused by this folder's Markdown. No `lat.md/` file was
  edited (the audit adds documentation only under `code-quality/`).

## 6.4 Interpretation

Every check that can be run cleanly passes, and the golden / reference baselines
confirm that current state hashes are unchanged by this read-only audit. The two
live `undefined`-key branches are not exercised by those baselines, so their
proposed fixes are expected to be hash-neutral; after implementation, re-run
`bun run types`, `bun run golden`, `bun run reference:check`, and the immutability
suite in an environment with a healthy Bun 1.3.14 and a `safe.directory` git
configuration. No golden update should be required.
