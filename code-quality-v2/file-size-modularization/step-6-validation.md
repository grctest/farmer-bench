# Step 6 — Validation

Validation contract for a future implementation. Current-tree evidence is recorded in [validation-evidence.md](validation-evidence.md).

## 6.1 Zero-behavior-change contract

A completed split must satisfy all of the following:

1. **Golden identity.** `bun run golden` (5 golden no-op files) passes with unchanged hashes. Any hash change means physics/order drift.
2. **Reference year.** `bun run reference:check` reports `Reference year verified (3 seeds, 1 fields, 12 scenarios)` with unchanged NAVs, lot counts, profitability flags and hashes.
3. **Public API.** `bun run api:check` and `bun run api:barrels` pass; `src/farmbench/api-manifest.json` still lists 1,007 names; `public/ops-runner.ts:51-63` unchanged.
4. **Reachability.** All symbols in step 3 are reachable from both their old hub path and any new leaf; `bun run orphans` and `bun run unused-exports` pass.
5. **Structure.** `bun run arch`, `bun run cycles`, `bun run function-size`, `bun run file-size` pass; `file-size --update` committed once with a smaller baseline.
6. **Docs.** `lat check` passes after the link/backlink migration in step 4 §4.3; every touched section keeps a ≤250-character leading paragraph.
7. **Full chain.** `bun run check` completes end-to-end, including catalog, realities, checklist, security, methodology, release and tests.

## 6.2 Current baseline status (unchanged tree)

| Check | Status |
|---|---|
| Static gates: `function-size`, `orphans`, `unused-exports`, `cycles`, `arch` | PASS (run against a faithful read-only snapshot; see evidence doc) |
| `bun run file-size` | BLOCKED — git dubious ownership + EIO while enumerating files; independent count matches baseline exactly |
| `bun run api:barrels`, `bun run reference:check`, `bun run check`, `bun run golden`, `bun test` | BLOCKED — intermittent EIO reading scripts/packages in this sandbox; no reliable clean run obtained |
| `lat check` | BLOCKED — `lat` CLI not installed; tool returns `Check failed` with no diagnostics |
| Prior-audit cross-check (not reused as evidence) | Reports gates green and one pre-existing exploit-probe fixture failure; line counts stale |

## 6.3 Discipline

- Fixed seed `--seed 1` for any run reproduction; no live model provider.
- Never change repo state to make a check pass (no `git config` writes, no `--update` invocations, no baseline edits during this audit).
- Compare golden/reference artifacts by hash before and after each proposed move; a diff is a rejected split.
