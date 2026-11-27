# Step 5 — Keep gates green

Sequence required by the prompt (`bun run orphans`, `unused-exports`, `cycles`, `arch`), with the size/function gates added as stop conditions. Results below are from the **unchanged tree**; raw outputs are in [validation-evidence.md](validation-evidence.md).

| Gate | Command | Current result | Hazard after a split |
|---|---|---|---|
| File length | `bun run file-size` | **Blocked** by environment EIO/git ownership; independent count matches baseline | A new file >1,500 or a baselined file growing fails. Shrinking is always accepted. |
| Function length | `bun run function-size` | **Pass** — `Function-length gate passed (595 files, 0 ratcheted exceptions)` | Never merge a large helper into a large function: `buildObservationContext` is 758 lines, `invokeToolCore` 648, `applyHarvestCompletion` 602, `runScheduler` 497. |
| Orphans | `bun run orphans` | **Pass** — `Orphan-module check passed (470 layer files)` | Every new engine/tools/runner leaf must be imported by a non-barrel caller. |
| Unused exports | `bun run unused-exports` | **Pass** — `Checked 228 accepted unused exports (21 removed; run --update)` | Nine path-qualified keys in split targets (step 4 §4.4). |
| Cycles | `bun run cycles` | **Pass** — `No runtime import cycles found` | Do not invert work-order hub/leaf direction; keep `dispatcher-*` dependency order `types → envelope → session → invoke`. |
| Architecture | `bun run arch` | **Pass** — `Architecture boundaries passed (291 engine file(s))` | New engine leaves must not import tools/runner/observe/persistence. |
| API barrels | `bun run api:barrels` | **Blocked** by module-resolution EIO in the sandbox | `public/ops-runner.ts` re-exports and the 1,007-entry manifest must stay identical. |

## 5.1 Ratchet semantics

`scripts/check-file-length.ts:36-87` is a ratchet: it fails only on a **new** oversized file or a baselined file that **grew**. All 12 oversized source files are baselined at their exact current counts, which is why CI is green today. After a successful split, run `bun run file-size --update` once to commit a smaller baseline; do not relax `MAX_LINES = 1_500`.

## 5.2 Stop conditions when choosing a destination

- 28 source files sit at 1,300–1,500 lines (step 1 §1.4). Moving shared primitives into any of them can create a new oversized file.
- Prefer new dependency-free leaves or the established leaves in `lat.md/design-decisions.md:59`.
- Keep `docs/reference/*.json` out of scope; they are generated and baselined at 1,501–2,240 lines.

## 5.3 Substitution for the blocked `file-size` gate

Until the sandbox git/EIO problem is resolved, verify size with a read-only counter equivalent to `check-file-length.ts:60-65` (read file, split on `/\r\n|\r|\n/`, subtract trailing newline) over `src/**/*.ts`, and compare to `scripts/file-size-baseline.json`. That is the method used for this audit; it produced exactly the 12 baselined paths and counts in step 1.
