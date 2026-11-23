# Step 6 — Validation results

All commands were read-only. The pinned Bun 1.3.14 binary was used
(`/workspace/.tools/bun1314/bin/bun`).

## Architecture gates — PASS

```
$ bun run arch       → Architecture boundaries passed (281 engine file(s)).
$ bun run cycles     → No runtime import cycles found
$ bun run orphans    → Orphan-module check passed (281 engine files).
$ bun test tests/unit/architecture.test.ts
                       1 pass / 0 fail
```

These also passed as stages of the aggregate `bun run check` (log lines
`arch`, `orphans`, `cycles` in the captured output).

## Aggregate `bun run check` — PARTIAL (did not complete)

First attempt failed immediately in `file-size` with
`fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`
because `scripts/check-file-length.ts:21` shells out to `git ls-files`.
Re-running with a per-command `GIT_CONFIG_COUNT/GIT_CONFIG_KEY_0=safe.directory`
environment override (no git config file was modified) let every structural
stage pass:

```
biome check src tests scripts   → 295 warnings / 1 info, 0 errors
check-file-length               → Checked 6274 files against the 1500-line limit (11 baselined)
check-function-length           → Function-length gate passed (574 files, 0 ratcheted exceptions)
tsc --noEmit                    → (no output, exit 0)
arch / orphans / cycles         → PASS (above)
check-unused-exports            → Checked 244 accepted unused exports (5 removed; run --update)
check-floating-promises         → No floating promises found
bun run farmbench catalog check → catalogHash 55ee8970…aeca, counts printed
realities:check                 → Realities matrix is current (211 entries)
checklist:check                 → Plan 14 checklist coverage 65/65
security                        → Security audit passed: 1616 files, 10 non-blocking findings
methodology:check               → 6 PASS checks
api:check                       → public API manifest matches 1000 exports
release-check                   → Release check passed
reference:check                 → Reference year verified (3 seeds, 1 fields, 12 scenarios)
bun test                        → in progress
```

`bun test` then reported one failure unrelated to architecture:

```
tests/unit/agent-readiness-v2-crossfile.test.ts:56
  Expected: "manage_bees"
  Received: "send_to_processing"
```

The aggregate command was terminated by the 10-minute wall-clock limit while
still running `bun test` (the `scripted_farm_year` CLI test alone takes >100 s).
This is an environment/time budget limitation, not an architecture-gate
failure; it is recorded as a validation blocker in `findings-and-fixes.md`.

## Golden tests — PASS

```
$ bun run golden
5 pass / 0 fail / 9 expect() calls (2 files, ~5.21 s)
```

## `lat check` — BLOCKED

The dedicated `lat_check` tool returned the bare message `Check failed` with no
diagnostics on three attempts. `lat_locate "Module layers"` and
`lat_locate "Architecture"` both returned `No sections matching query`, and
`lat_refs "design-decisions#Cycle-free module graph"` returned
`No references found`, even though those sections exist in `lat.md/`. No `lat`
CLI is on `PATH` and none was found under `node_modules/.bin`, so the failure
could not be reproduced or diagnosed. `lat check` therefore remains unverified
for this audit; this is documented as a blocker rather than a pass.

## Independent verification

- Parsed 574 `src/farmbench/**/*.ts` files with the repository TypeScript
  compiler: 0 engine→outer edges (value, type-only, or dynamic), 0 SCCs
  (dynamic imports included), 13 CLI/season/provider dynamic edges enumerated.
- Verified no live provider call was made and a fixed seed (`--seed 1`) was the
  probe reference; all analysis commands were read-only.
