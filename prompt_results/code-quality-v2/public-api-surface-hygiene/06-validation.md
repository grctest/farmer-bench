# Step 6 — Validation posture

**Command-based validation was intentionally skipped per operator instruction.** No `bun`, `bun test`, `bun run api:check`, `bun run api:barrels`, `bun run unused-exports`, `bun run orphans`, `bun run check`, manifest generator, benchmark, or `lat check` was executed. No output from those commands is attached as evidence. All evidence in this folder is from Read/Grep/Glob and static comparison.

## 6.1 What was verified statically instead

| Check (normally a command) | Static substitute performed | Result |
|---|---|---|
| `api:check` (manifest vs `index.ts`) | Full barrel-to-manifest comparison (step 1b) | Consistent: 1007 names map in both directions; no gap or stale entry |
| `api:barrels` (entry-point drift) | Read `check-api-barrels.ts:24-49` and verified preconditions from source | Engine entry points equal; ops-surface ⊆ root |
| `unused-exports` / `orphans` | Read generator/gate source; Grep importer of `ops.ts` | No export removed; `ops.ts` intentionally unimported and documented |
| Discriminated envelope tests | Read `dispatcher.ts:321-352` + re-export chain | Union, predicates, and typed failure data intact |
| `lat check` | Read the four focus docs and cross-doc links | No `lat.md/` file edited; not run |

The committed manifest fingerprint is `bd1cfa892b2c74e41917ae4475fcadcf417870c9254461f2056eade71731f2c6` (`api-manifest.json:1012`) over 1007 names (`:4-1010`); this was **not** recomputed by running `generate-api-manifest.ts`.

## 6.2 Recommended validation for the implementation follow-up (not run here)

When the proposed text-only changes in [`findings-and-fixes.md`](findings-and-fixes.md) are actually implemented, the operator should run, per the prompt §3.6 and `package.json:15`:

1. `bun run api:manifest` then `bun run api:check` — regenerate/confirm the manifest if any runtime export changes.
2. `bun run api:barrels` — confirm engine entry-point equality and ops subset.
3. `bun run unused-exports`, `bun run orphans` — no newly dead or unwired module.
4. `bun run check` — full gate chain.
5. `lat check` — knowledge-graph validation (see out-of-scope blocker below).
6. `bun run docs` (`package.json:29`) if the type surface or barrel layout changes, to refresh TypeDoc.

## 6.3 Out-of-scope blockers

- **Command validation intentionally skipped:** per the operator's hard resource rule, no command above was run; consistency is a static finding, not a command-verified one.
- **Pre-existing `lat check` errors:** the prior audit reported 14 unrelated errors in `lat.md/agent-readiness.md`, `machinery-labor.md`, `tool-domains.md`, `weather.md`, and `tests/**`. These were not re-run or modified in this read-only pass and are outside the public-API focus docs.
- **Environment blocker from prior audit:** `bun run check` previously failed at `file-size` on a git "dubious ownership" error (`scripts/check-file-length.ts:21`) — environment, not an API defect. Not re-attempted here.

None of these blockers affect the runtime public surface, and none was changed as part of this audit.
