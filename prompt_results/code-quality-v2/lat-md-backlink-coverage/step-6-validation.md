# Step 6 — Validation (prompt §3.6)

Run `lat check` and the aggregate `bun run check`; record output. Both are **blocked by environment filesystem errors**, not by the proposed documentation changes (which were not applied).

## Environment note (important for interpreting results)

This workspace's filesystem intermittently returns `EIO` (`lstat`, `open`, `scandir`, `statx`) even for plain `fs.readFileSync`/`lstatSync` on existing files. Concurrent heavy I/O from other sessions (a full repo copy to `/tmp` that filled the 200 MB tmpfs) aggravated it. All analysis here used retry-wrapped sequential reads. Consequently the two validation commands could not complete; the outputs below are the actual captured results.

## `lat check` — opencode tool

```
lat_check()  ->  "Check failed"
```

The tool returned no per-error detail. Ancillary tools are also degraded:

```
lat_search("lat.md backlink coverage ...")  -> "No results found."
lat_locate("V3 findings remediation current implemented state") -> "No sections matching query."
lat_locate("navigation") -> "No sections matching query."
lat_section("Navigation guide") -> "Section not found."
lat_refs("src/farmbench/engine/facade.ts#snapshot") -> "No references found."
lat_refs("architecture#Run lifecycle") -> "No references found."
```

This is consistent with an unbuilt/unreadable search index in the environment, not with the section disappearing (the section and refs exist in source; verified by direct read).

## `lat check` — cached CLI (lat.md 0.13.11)

```
$ node /home/opencode/.npm/_cacache/_npx/ae5daf321c26c2fa/node_modules/lat.md/dist/src/cli/index.js --no-color check
EXIT 1
node:fs:2153
  const stats = binding.lstat(
                        ^
Error: EIO: i/o error, lstat '/workspace/farmer-bench/lat.md/.cache'
    at lstatSync (node:fs:2153:25)
    at assertCachePath (.../@lat.md/core/dist/cache-path.js:20:20)
    ...
    at async checkCodeRefs (.../lat.md/dist/src/cli/check.js:233:68) {
  errno: -5,
  code: 'EIO',
  syscall: 'lstat',
  path: '/workspace/farmer-bench/lat.md/.cache'
}
```

Individual subcommands (`check md`, `check links`, `check code-refs`, `check index`, `check sections`, `check diagrams`) failed the same way or with `EIO: ... lstat '/workspace/farmer-bench/lat.md'` / `scandir '/workspace/farmer-bench/lat.md'`; 5–8 process-level retries did not clear it.

## Independent link validation performed instead

Read-only Node scanners replaced the unavailable CLI checks:

```
=== SUMMARY ===
{"docCount":61,"linkCount":2791,"symbolLinkCount":2373,"wholeFileSourceLinks":160,"brokenSourceCount":14,"brokenSectionCount":103}
```

- All 14 symbol-link candidates were manually re-verified against declarations and are **false positives** of the regex heuristic (see step 1). No genuine broken `src/...#symbol` link was found.
- The 103 section-link candidates were parsed artifacts of the scanner's H1 handling; spot checks (`simulation#Simulation core`, `architecture#Module layers`, `docs/reference/scripted-year-baseline.json`) confirmed they resolve.
- Leading-paragraph scan: zero violations (step 4).
- `@lat:` comment scan (1,480 comments across source + tests): 3 target nonexistent spec sections — all in tests, out of scope (see findings F-07).

## `bun run check`

```
$ bun run check
$ bun run lint && bun run file-size && ... && bun run test
$ biome check src tests scripts
/usr/bin/bash: line 1: /workspace/farmer-bench/node_modules/.bin/biome: Input/output error
error: script "lint" exited with code 126
error: script "check" exited with code 126
=== CHECK EXIT: 126 ===
```

Direct Biome invocation (bypassing the EIO-affected `.bin` symlink):

```
$ /workspace/farmer-bench/node_modules/@biomejs/cli-linux-x64/biome check src tests scripts
/workspace/farmer-bench/scripts/bench internalError/io  INTERNAL
  × Input/output error (os error 5)
/workspace/farmer-bench/tests internalError/io  INTERNAL
  × Input/output error (os error 5)
/workspace/farmer-bench/src/farmbench internalError/io  INTERNAL
  × Input/output error (os error 5)
configuration
  × Biome exited because the configuration resulted in errors. Please fix them.
EXIT 1
```

The aggregate gate therefore stops at `lint`; `file-size`, `function-size`, `types`, `arch`, `orphans`, `unused-exports`, `floating-promises`, `cycles`, `catalog`, `realities:check`, `checklist:check`, `security`, `methodology:check`, `api:check`, `api:barrels`, `release-check`, `reference:check`, and `test` never run this session. This is an environment blocker; it is not evidence about the proposed documentation edits (none were applied).

The earlier audit recorded `Found 42 errors, Found 295 warnings` from a prior lint run; that result is historical and was **not** reproduced here — the current failure is `EIO`, so it is not safe to claim those counts still hold.

## Git evidence

```
git status --short  -> fatal: detected dubious ownership ... (per-command -c safe.directory used)
git -c safe.directory=/workspace/farmer-bench status --short
  error: unable to open loose object 0b2e...: Input/output error
  error: bad tree object HEAD
```

The git object store has I/O errors, so history could not be used to confirm whether earlier fixes were applied. All "still present" findings were verified directly against current file content.

## Required re-run in a healthy environment

1. `lat check` — expect failures from the three out-of-scope test-spec dangling refs (F-07) until the test-spec alignment workstream fixes them; all in-scope link/paragraph/section errors should be absent once the proposed fixes are applied.
2. `bun run check` — after lint/format baseline is green, confirm documentation-only edits do not regress downstream gates.
3. No live model provider and no seed-dependent reproduction were used for this audit.
