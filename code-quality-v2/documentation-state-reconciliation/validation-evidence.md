# Validation evidence — raw command outputs (v2 audit)

Commands were executed read-only. Because the workspace is a flaky 9p mount, they were run from a byte-for-byte local snapshot at `/var/tmp/docstate-fb` populated from `git ls-files` plus `node_modules`; no repository file was modified to make a check pass. Paths in outputs reflect that snapshot root.

## Environment and mount

```
$ /workspace/farmer-bench/node_modules/bun/bin/bun --version   (copied locally)
1.3.14

$ mount | grep workspace
C:\ on /workspace type 9p (rw,noatime,aname=drvfs;path=C:\;uid=0;gid=0;metadata;symlinkroot=/mnt/host/,cache=0x5,access=client,msize=65536,trans=fd,rfd=5,wfd=5)

# single-file read reliability on the 9p mount
single-file cat: ok=11 fail=19        (30 attempts; EIO on 19)
```

Representative EIO failures from a direct (un-snapshotted) probe:

```
error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/timeline.ts"
error: Cannot find module './cli/commands/archive-run.ts' from '/workspace/farmer-bench/src/farmbench/cli.ts'
error loading current directory
error: An internal error occurred (CouldntReadCurrentDirectory)
```

## `lat check`

```
lat_check (MCP tool) -> "Check failed"        (repeated twice, no diagnostics)
lat_search(...)      -> "No results found."
lat_locate("Validity") -> "No sections matching query."
$ command -v lat
<empty>
```

`.opencode/plugins/lat.ts:5-9` (read-only inspection):

```
const LAT = {"command":"lat","args":[]}
function run(args: string[]): string {
  return execFileSync(LAT.command, [...LAT.args, ...args], {
    cwd: process.cwd(), encoding: "utf-8", timeout: 30_000,
  })
}
```

Conclusion: the failure is tool unavailability, not a proven documentation defect. Manual substitutes below pass.

## Manual structural checks

```
$ python3 /var/tmp/docstate_struct.py
=== SECTION HYGIENE ===
hygiene issues: 0
=== BROKEN LINKS ===
broken links: 0

$ python3 - <<'PY'   # link count over 61 non-test docs
files=61 wiki_links=2791
PY
```

Prior-audit issue resolution (fresh read of current files):

```
lat.md/agent-readiness.md:65  lead length after stripping wiki links = 241   (prior: 489)
lat.md/lat.md:5  Source modules carry `// @lat:` comments that link a concrete section — for example `// @lat: [[navigation]]` — describing their behavior.
lat.md/agent-readiness.md:55  ... The set is indexed in [[sales-prompts/README.md]] and has been audited into [[agent-sales-readiness]] ...
```

## CLI probes (fixed seed 1)

```
$ bun src/farmbench/cli.ts --help            exit=0, 2915 bytes
FarmBench 0.1.0
...
 farmbench run [--seed <value>] [--driver <noop_loop|scripted_farm_year|ai>] [--years <count>]
 farmbench catalog check
 farmbench validity <evidence.json> ...
 farmbench publish <evidence.json> ...
```

```
$ bun run farmbench catalog check            exit=0
{
  "kind": "catalog_check",
  "schemaVersion": 1,
  "counts": { "calendarCheckpoints": 20, "crops": 15, "products": 61, ... },
  "catalogHash": "55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca"
}
```

```
$ bun run farmbench smoke --seed 1           exit=0
{
  "kind": "m0_noop_clock_smoke",
  "seed": "1",
  "phasesAdvanced": 4,
  "finalClock": { "yearIndex": 0, "day": 2, "phase": "morning", "ticks": 4 },
  "notice": "This smoke test does not run farm mechanics and is not a scored benchmark run.",
  "stateHash": "e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a"
}
```

```
$ bun run farmbench run --seed 1             exit=0
{
  "seed": "1",
  "steps": 1460,
  "finalHash": "07cc9bfa84cfc1ad8588391ab8f02a0246ac2fdc52e97de85e2fc1520bc72fbd",
  "navCents": 18151844
}
```

```
$ bun run farmbench run --driver scripted_farm_year --seed 1    exit=0
{
  "seed": "1",
  "completedYears": 1,
  "cropYears": [ "corn_early" ],
  "ticks": 1460,
  "finalHash": "da2eef6f059b90d8cd97ed5b947e88db8ab53a8281978abc265796ff3497976c",
  "navCents": 20663327,
  "score": { ... }
}
```

```
$ bun run farmbench run --driver scripted_farm_year --seed 1 --years 2    exit=0
stderr:
{"level":"info","message":"run started","tool":"scripted_farm_year"}
{"level":"warn","message":"scored run persistence failed: UNIQUE constraint failed: run_meta.run_id","tool":"scripted_farm_year"}
stdout head:
{ "seed":"1", "completedYears": 2, "cropYears":["corn_early","soybean"], "ticks":2920,
  "finalHash":"8600a3002cf80a04814ae73b4eddb4e893b5ad5fbe20f693e2daa53b1431f934", ... }
```

```
$ bun run reference:check                   exit=0
Reference year verified (3 seeds, 1 fields, 12 scenarios).
```

Baseline artifact values used for the numeric reconciliation:

```
docs/reference/scripted-year-baseline.json
seed 1: profitCents -470673, profitable false, terminalNavCents 20663327
seed 2: profitCents  883993, profitable true
seed 3: profitCents 1511275, profitable true
```

## `bun run check` — gate outputs

```
$ bun run check
CHECK_EXIT=1 (test stage), 529 lines of output
```

Chain banner (package.json#scripts.check):

```
$ bun run lint && bun run file-size && bun run function-size && bun run types && bun run arch && bun run orphans && bun run unused-exports && bun run floating-promises && bun run cycles && bun run catalog && bun run realities:check && bun run checklist:check && bun run security && bun run methodology:check && bun run api:check && bun run api:barrels && bun run release-check && bun run reference:check && bun run test
```

Gate outputs observed (all passed):

```
Checked 1262 files in 571ms. No fixes applied.
Found 286 warnings.
Found 1 info.
Checked 1833 files against the 1500-line limit (23 baselined oversized files)
Function-length gate passed (595 files, 0 ratcheted exceptions).
Architecture boundaries passed (291 engine file(s)).
Orphan-module check passed (470 layer files).
Checked 228 accepted unused exports (21 removed; run --update)
No floating promises found
No runtime import cycles found
catalogHash: 55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca
Realities matrix is current (211 entries).
Plan 14 checklist coverage: 65/65 items
Plan 14 checklist tool+mechanic coverage: 65/65 items
Security audit passed: 1708 files, 11 direct dependencies, 10 non-blocking finding(s).
PASS nav-identity: assets 1000c balance against claims
PASS no-arbitrage: round trip nets -120c
PASS margin-rule: all bots held the margin
PASS thermal-time: cool 6 vs warm 9 GDD
PASS feed-response: low 15kg vs full 30kg
PASS withdrawal-discipline: blocked at tick 4, clear at tick 8
{ "kind": "methodology_check", "schemaVersion": 1, "pass": true, "checks": 6 }
public API manifest matches 1007 exports
API barrel consistency passed (1007 root, 670 engine, 160 ops exports).
Release check passed.
Reference year verified (3 seeds, 1 fields, 12 scenarios).
$ bun test
```

## `bun test` — reproduced failure and environment blockers

Isolated reproduction:

```
$ bun test tests/unit/zz-todo-v3-contracts.test.ts -t 'season report leaderboard equals the CLI leaderboard'
EXIT=1
789 |         { FARMBENCH_DATA_DIR: dataDir },
790 |         (text) => output.push(text),
791 |         (text) => errors.push(text),
792 |       );
793 |       expect(code).toBe(0);
794 |       expect(errors).toEqual([]);
                           ^
error: expect(received).toEqual(expected)
- []
+ [
+   "rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)",
+ ]
(fail) todo v3 contracts > season report leaderboard equals the CLI leaderboard from artifacts [743.69ms]
 0 pass
 37 filtered out
 1 fail
Ran 1 test across 1 file. [1381.00ms]
```

Full-suite environment failures before redirecting `TMPDIR`:

```
ENOSPC: no space left on device, write
SQLiteError: database or disk is full
error: script "check" was terminated by signal SIGTERM (Polite quit request)
```

After `TMPDIR=/var/tmp/fb-tmp`, the suite still exceeded the time budget; progress captured before termination:

```
tests/unit/cli.test.ts:
{"level":"info","message":"run started","tool":"noop_loop"}
{"level":"info","message":"run completed","tool":"noop_loop"}
{"level":"info","message":"run started","tool":"scripted_farm_year"}
{"level":"info","message":"run completed","tool":"scripted_farm_year"}
(fail) CLI > runs the scored scripted farm-year driver [207030.61ms]
  ^ this test timed out after 90000ms.
```

## Repository state

`git status` on the real workspace could not be read reliably (dubious-ownership guard plus repeated `.git/index` / loose-object `EIO`):

```
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
error: unable to open loose object 7e02d16130648953f5cfb589e761c757fb22d487: Input/output error
error: bad tree object HEAD
```

No git config was changed. All writes by this audit were confined to `code-quality-v2/documentation-state-reconciliation/`; helper scripts and snapshots were kept outside the repository under `/var/tmp/` and `/tmp/opencode/`.
