# Step 6 — Validation results (evidence)

All commands were read-only. A `bun` binary is not on `PATH` in this
environment; the workspace-local binary
`/workspace/farmer-bench/node_modules/.bin/bun` (v1.3.14) was used by prefixing
`PATH="$PWD/node_modules/.bin:$PATH"`. No repository file was modified to make
any check pass.

## 1. `bun run catalog` — PASS

```
$ bun run catalog
$ bun run farmbench catalog check
$ bun src/farmbench/cli.ts catalog check
{
  "kind": "catalog_check",
  "schemaVersion": 1,
  "counts": { "calendarCheckpoints": 20, "crops": 15, "productCategories": 11,
    "products": 61, "priceIndices": 4, "supplierPolicies": 6,
    "unpricedRequirements": 6, "machines": 32, "startingFleet": 10,
    "parcels": 6, "animals": 9, "marketChannels": 5, "grainHandlingProfiles": 14 },
  "catalogHash": "55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca"
}
CATALOG_EXIT=0
```

## 2. Targeted boundary test selection — PASS

Command: `bun test` on `tests/unit/catalog/validate.test.ts`,
`tests/unit/catalog/loader.test.ts`, `tests/unit/tools/boundary.test.ts`,
`tests/unit/tools/schema-handler-parity.test.ts`,
`tests/unit/tools/tool-arg-keys.test.ts`,
`tests/unit/tools/wave-a-schema-fallbacks.test.ts`,
`tests/unit/runner/invoke-batch-rollback.test.ts`,
`tests/unit/runner/dispatcher-payload.test.ts`,
`tests/unit/persistence/integrity.test.ts`,
`tests/unit/providers/session-prompt-boundary.test.ts`.

```
bun test v1.3.14 (0d9b296a)

 55 pass
 0 fail
 1709 expect() calls
Ran 55 tests across 10 files. [12.81s]
EXIT=0
```

## 3. Full `bun test` — DID NOT COMPLETE (pre-existing unrelated failure observed)

`bun test` was given 600 s and did not finish; output was written to
`/tmp/opencode/full-bun-test.log` (outside the repository). The partial log:

```
bun test v1.3.14 (0d9b296a)
tests/unit/agent-readiness-v2-crossfile.test.ts:
...
error: expect(received).toBe(expected)
Expected: "manage_bees"
Received: "send_to_processing"
      at /workspace/farmer-bench/tests/unit/agent-readiness-v2-crossfile.test.ts:56:50
(fail) HF-5/HF-14 apiary observation > apiary slice, alerts and bees lever reach get_observation
tests/unit/cli-season-models.test.ts: ... season completed
tests/unit/cli.test.ts: ... run completed (scripted_farm_year ~100 s) ...
```

Notes: the one observed failure is in an **agent-readiness observation test**,
not in any validation-boundary test, and predates this audit (the audit made no
changes). The suite is long-running (a single `cli.test.ts` scripted-year case
took ~100 s), so a clean full-suite pass/fail could not be captured within the
time budget. The targeted selection covering all four boundaries passed.

## 4. `bun run check` — FAILED EARLY (environment, not code)

```
$ bun run check
... lint: "Checked 1183 files in 2s. No fixes applied.
          Found 295 warnings. Found 1 info."
$ bun run scripts/check-file-length.ts
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
  git config --global --add safe.directory /workspace/farmer-bench
error: Command failed: git ls-files -z --cached --others --exclude-standard
error: script "file-size" exited with code 1
error: script "check" exited with code 1
CHECK_EXIT=1
```

`check` chains `lint → file-size → … → test`; it failed at `file-size` because
`scripts/check-file-length.ts:21` shells out to `git ls-files`, and this sandbox
marks the repo as untrusted. Fixing that would require a git config change,
which is outside this read-only task, so the remaining chained gates (including
the full test phase) were not reached. Equivalent read-only gates were run
individually below.

## 5. Individual static gates — PASS

```
$ bun run types        # tsc --noEmit
TYPES_EXIT=0

$ bun run arch
Architecture boundaries passed (281 engine file(s)).
ARCH_EXIT=0

$ bun run security
[medium] ... 10 floating-range dependency findings ...
Security audit passed: 1616 files, 11 direct dependencies, 10 non-blocking finding(s).
SEC_EXIT=0

$ bun run api:check
public API manifest matches 1000 exports
API_EXIT=0
```

## 6. `lat check` — UNAVAILABLE

```
$ lat check
/usr/bin/bash: line 1: lat: command not found
LAT_EXIT=127
```

No `lat` CLI exists on `PATH`, in `node_modules/.bin`, or as a global npm
package in this environment (only `npm@11.20.0` is global). The repository does
ship the `.agents/skills/lat-md` guidance, but no runnable validator, so
`lat check` could not be executed. This is an environment limitation, not a
graph-validation failure; it is reported as a blocker in the final summary.

## Validation summary

| Check | Result | Key output |
|---|---|---|
| `bun run catalog` | PASS | exit 0; catalogHash `55ee8970…` |
| Targeted boundary tests | PASS | 55 pass / 0 fail / 1709 assertions |
| Argument-schema tests | PASS | covered by targeted selection (`schema-handler-parity`, `tool-arg-keys`, `wave-a-schema-fallbacks`) |
| Full `bun test` | INCOMPLETE | >600 s; one pre-existing unrelated failure in `agent-readiness-v2-crossfile.test.ts:56` |
| `bun run check` | BLOCKED | git "dubious ownership" at `file-size` (env) |
| `types` / `arch` / `security` / `api:check` | PASS | 0 / 281 files / 10 non-blocking / 1000 exports |
| `lat check` | UNAVAILABLE | `lat: command not found` |
