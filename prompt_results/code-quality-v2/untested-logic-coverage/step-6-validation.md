# Step 6 — Validation evidence

## Run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output |
| `./node_modules/.bin/biome check src tests scripts` | exit 0 with 464 non-fatal warnings |
| `grep -rl` symbol search over 741 `.test.ts` files | `persistScoredRun`, `applyHarvestCompletion`, `invokeToolCore` → no direct references; `errorMessage`, `canonicalToolCode`, `uniform`, `runTick`, `assertSameSystemSet` → covered |

## Not run (blockers)

`bun test`, `bun run test:coverage`, `bun run types`, `bun run check` — `bun` is not installed. **No coverage percentage is claimed**; gaps were located by direct symbol-reference search and source reading, which cannot detect branches exercised only indirectly. The dedicated `lat_check` tool reported an undifferentiated failure while the repository-local `lat check` passed; the CLI is recorded as authoritative.

## What green checks do and do not prove

`lat check` validates the existing spec/backlink linkage; it does not find untested code. `tsc --noEmit` compiles current tests; no new test was added, so it says nothing about the proposed guards. Because this is an analysis-only pass with no test files written, a post-change coverage run is not possible — [verification.md](verification.md) lists the exact commands for the later implementation pass.
