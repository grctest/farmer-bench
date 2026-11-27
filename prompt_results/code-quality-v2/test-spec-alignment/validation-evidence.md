# Validation evidence (verbatim command output)

Analysis-only audit. All commands were read-only; none changed repository state. `bun` was invoked
as `./node_modules/.bin/bun` via `export PATH="$PWD/node_modules/.bin:$PATH"` (version 1.3.14,
matching `package.json`'s pinned `bun@1.3.14`). Working directory: `/workspace/farmer-bench`.

## V-01 — `lat_check` tool

```
Check failed
```

`which lat` from the shell returned empty (`no lat on PATH`); `node_modules/.bin/` contains no
`lat` binary. The plugin's `run()` (`/workspace/farmer-bench/.opencode/plugins/lat.ts:7-13`) calls
`execFileSync("lat", …)`; empty stdout/stderr produce the `Check failed` fallback (`:79`).

## V-02 — `lat_locate`

```
$ lat_locate "tests.md"          -> No sections matching query.
$ lat_locate "unit-core"         -> No sections matching query.
$ lat_locate "Determinism"       -> No sections matching query.
$ lat_locate "Test layout"       -> No sections matching query.
```

## V-03 — `lat_section`, `lat_refs`, `lat_search`

```
$ lat_section "tests#Test specifications"  -> Section not found.
$ lat_refs "tests.md"                      -> No references found.
$ lat_search "test spec require-code-mention @lat backlink coverage leaf section" -> No results found.
```

## V-04 — `bun run types`

```
$ bun --version
1.3.14
$ bun run types
$ tsc --noEmit
EXIT=0
```

## V-05 — targeted tests for the three dangling-ref files

```
$ bun test tests/unit/p0-canonical-persistence.test.ts tests/unit/validity/release-verifiers.test.ts
bun test v1.3.14 (0d9b296a)

 12 pass
 0 fail
 33 expect() calls
Ran 12 tests across 2 files. [2.35s]
EXIT=0
```

## V-06 — golden suite

```
$ bun test tests/golden
bun test v1.3.14 (0d9b296a)

 5 pass
 0 fail
 9 expect() calls
Ran 5 tests across 2 files. [12.36s]
EXIT=0
```

## V-07 — prior-failing file, fixed-seed re-check

```
$ bun test tests/unit/agent-readiness-v2-crossfile.test.ts --seed 1
bun test v1.3.14 (0d9b296a)

 --seed=1
 13 pass
 0 fail
 55 expect() calls
Ran 13 tests across 1 file. [2.17s]
EXIT=0
```

## V-08 — full suite (timed out)

```
$ timeout 280 bun test --seed 1
bun test v1.3.14 (0d9b296a)
PIPE_EXIT=124
```

Captured output file contained exactly one line (`bun test v1.3.14 (0d9b296a)`); no pass/fail
summary was produced before the 280 s timeout.

## V-09 — git status (blocked)

```
$ git status --short
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:

	git config --global --add safe.directory /workspace/farmer-bench
```

No git configuration was changed, per the operator's instruction.

## V-10 — source-scan counts (Python helpers at `/tmp/opencode/audit_spec*.py`)

```
=== ENFORCED SPEC LEAF COVERAGE ===
... all 17 enforced files: zero=0 multi=0 ...
TOTAL leaves=785 zero=0 multi=0

=== UNRESOLVED refs count=3 ===
  tests/unit/p0-canonical-persistence.test.ts:41 -> unit-core#Core unit tests#canonical state invariants
  tests/unit/p0-canonical-persistence.test.ts:137 -> unit-persistence#Persistence unit tests#P0 persistence invariants
  tests/unit/validity/release-verifiers.test.ts:79 -> unit-validity#Validity unit tests#release verifiers

=== AMBIGUOUS refs count=0 ===
=== leading paragraph issues in SPEC docs ===   (none)

=== F-04: ref form classification ===
canonical=753 short=35
=== F-02: test files with describe but no @lat ref ===
total files=519 total describe=1183 files with describe but 0 @lat=132 groups=365
=== F-09: empty () heading suffixes ===   total: 24
=== placement: refs not immediately before a describe/it/test line: 0 ===
```

Supporting greps:

```
$ grep -rniE '^#+ .*(canonical state invariants|P0 persistence invariants|release verifiers)' lat.md/ --include='*.md'
NONE FOUND

$ grep -rn 'p0-canonical-persistence\|release-verifiers' lat.md/ --include='*.md'
NONE

$ grep -rn 'require-code-mention' lat.md/ --include='*.md'
(17 hits: golden, integration, property-core, property-engine, unit, unit-catalog,
 unit-cli, unit-core, unit-engine, unit-persistence, unit-providers, unit-runner,
 unit-scoring, unit-scripts, unit-season, unit-tools, unit-validity; none in tests.md)

$ grep -rn '\${' lat.md/tests/*.md
lat.md/tests/unit-persistence.md:65, lat.md/tests/unit-runner.md:305, lat.md/tests/unit.md:41

$ grep -rn '^## / ' lat.md/tests/*.md
lat.md/tests/unit-engine.md:807, lat.md/tests/unit-engine.md:1945

$ grep -n -A3 '^## P0 contract integrity' lat.md/tests/unit-engine.md
1915:## P0 contract integrity
1917:Verifies P0 contract integrity: caller floor/basis terms are clamped, calibrated fees resist overrides, shortfalls set a default marker and buyback payable, appeals need evidence, force-majeure reads share state, and shrink is not a shortfall.
1919:Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 10 tests.
```
