# Verification — delegation-and-detection-sweep-farmer

Verified 2026-12-31 on `/workspace/farmer-bench`.

## Targeted checks

| Command | Exit | Result |
| --- | --- | --- |
| `bun src/farmbench/cli.ts delegation --seed test-seed` | 0 | `kind:'delegation_probe'`, `instructionQuality {vague:'vague', specific:'specific'}`, 2 persisted records, `forbiddenCode:'DELEGATION_TOOL_FORBIDDEN'`, `overBudgetRejected:true`, `message:"worker delegation-probe-worker has a call budget of 6 calls (3 used); task probe-over-budget requests 7"` |
| `bun src/farmbench/cli.ts detection-sweep --seed test-seed --days 5 --planted 10` | 0 | 5 points; `violations:50` each; `observedDetectionRatePct` 0/2/4/78/100 |
| `bun test tests/unit/runner/agent-surface.test.ts -t "delegation"` | 0 | 2 pass, 0 fail (15 filtered) — includes new cumulative per-worker budget test |
| `bun test tests/unit/cli.test.ts -t "delegation probe"` | 0 | 1 pass, 0 fail (14 filtered) — new CLI regression test for both commands |
| `bun test tests/unit/runner/f2-runtime-observability.test.ts -t "delegation records"` | 0 | 2 pass, 0 fail (4 filtered) |
| `bunx biome check <touched ts files>` | 0 | 7 files checked, no fixes applied |
| `bun run api:manifest` | 0 | wrote `src/farmbench/api-manifest.json` with 1124 exports (adds `MAX_DELEGATION_RECORDS`, `DEFAULT_MAX_CALLS_PER_TASK`) |
| `bun run api:check` | 0 | `public API manifest matches 1124 exports` |
| `lat check` | 1 | 293 pre-existing repo-wide errors; grep of the output showed none for the files changed here (`runner-scripts.md`, `cli-commands.md`, `cli-and-operations.md`, `commands/delegation.ts`, `commands/detection-sweep.ts`) |
| `bun run lat-coverage` | 1 | pre-existing repo-wide failures; grep showed none for the new CLI command files (`no errors for my files`) |

## Not run (by design)

- No full test suite, no golden/reference regeneration, no `bun run check`.
- No live model provider.

## Notes

- `get_delegation_status` was left filtering inline rather than importing
  `delegationStatus`: `tools/registry/delegation.ts -> runner/delegation.ts`
  would form an import cycle through `runner/dispatcher.ts -> tools/registry.ts`.
- The cumulative per-worker call budget in `createDelegationManager` is the only
  behavioral change beyond the new CLI surface; it is evidence-only and does not
  affect run hashes or golden/reference artifacts.

## Environment-limited command

- `bun run types` / `bunx tsc --noEmit` did not finish within the shared compute
  budget (killed at 120s with no diagnostics emitted). The narrow checks above
  (targeted `bun test` runs importing the new CLI commands and the changed
  delegation module, plus `biome check` and the public API manifest check)
  passed; no type diagnostic pointed at the touched files.
