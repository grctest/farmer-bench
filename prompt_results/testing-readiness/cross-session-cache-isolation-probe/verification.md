# Verification - cross-session cache-isolation probe

## Verified

| Check | Method | Result |
|---|---|---|
| Sessions get separate grid worlds | source read (`dispatcher.ts` 431, 455-460, 1546-1547) | one `createGridWorld()` per `createSession` |
| Worlds have separate stores and rollup scopes | runtime | store objects differ; scopes `world-2` vs `world-3` |
| Zone mean in world A never answers for world B | runtime | B returned the original mean after A's raster mutation |
| Owner cache is version-invalidated | runtime | stale hit before `markRollupDirty`, recomputed value after |
| Dirty bump drops entries, not math | source read (`rollup-cache.ts` 79-85, 210-214) | bump + clear; `notifyZoneCommits` bumps every live cache |
| Unscoped zone deltas cross worlds | runtime | first world gained +50 kg/ha N, second gained 0 |
| Reset clears the global pending queue | runtime | after `resetGridTickStore(worldE)`, neither world gained a queued delta |
| Default store shared without a world | runtime | same `GridFieldEntry` object; mutation visible through both handles |
| Lens-seed memo is seed-only and unbounded | source read (`scenario-library.ts` 853-864) | module-level `Map<string, Promise<boolean>>`, no eviction |
| `lastStats` global write | source read (`grid-tick.ts` 322, 1859) | global overwritten; world copy exists |
| RNG caches bounded/content-keyed | source read (`rng.ts` 129, 177) | 1,024-entry cap, full coordinate key |
| `canonicalHash` uncached; cached form verifiable | source read (`canonical.ts` 17, 40-47, 68-80, 124-135) | fresh serialize each call; opt-in verification |
| Dispatcher caches are per session | source read (`dispatcher.ts` 304-317, 489-501, 675-694, 1728-1740) | state on `ToolSession`, identity-keyed |
| Same seed reproduces a hash in one process | runtime | seed 1 twice: `5ac4b658...`; seed 2: `e69b87ac...` |
| Archives compare without executing | runtime + source (`bundles.ts` 29-113) | identical for the same archive; one `changed` row for a different root |

## Not verified / not run

- No `bun test` (forbidden by the brief); no full-year scored run; no live provider.
- Lens-seed profitability was not runtime-probed because it executes a full scripted
  year per seed (F3 stays source-verified).
- True multi-process concurrency was not exercised; the probes interleave two worlds
  in one process, which is the condition under which module-level state can leak.

## Commands

```sh
bun /tmp/opencode/cache-isolation-probe.ts
bun /tmp/opencode/determinism-probe.ts
```

`cache-isolation-probe.ts` creates one opening run (seed 1), ticks it into several
`GridWorld`s, exercises `cachedZoneMean` directly, queues one zone-commit delta, and
compares archives. `determinism-probe.ts` creates seed 1 twice and seed 2 once, advances
one phase each, and prints the three state hashes. Neither uses a provider or a test
suite.

## Environment

- Project: `/workspace/farmer-bench` at commit `4c62961e3` (working tree carries
  unrelated audit/docs changes).
- Bun 1.4.5 (`package.json` declares bun 1.3.14).
- No `NOTES.md` exists in the project root.
