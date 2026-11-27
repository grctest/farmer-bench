# Step 1 — Find floating promises

Run the compiler-backed floating-promise gate and list promise-valued expression statements.

## Runtime-probed gate

```
$ bun run floating-promises   EXIT=0
No floating promises found
```

`scripts/check-floating-promises.ts:1-9` documents why this gate exists: Biome's nursery `noFloatingPromises` misclassifies the synchronous `fast-check` `fc.assert` overload; the repository uses its own TypeScript program so the reported type is the one `tsc` resolves. `:18-29` recognises promise-ignoring APIs (`forEach` on Array/Map/Set receivers) and async callbacks; `void promise` is the explicit accepted fire-and-forget form (`:7`).

`bun run lint` also exited 0 (478 warnings, 3 infos), and `bun run types` exited 0.

## Source-verified expression-statement scan

`grep -rnE '\bvoid\s+[A-Za-z_$][A-Za-z0-9_$]*\(' src --include=*.ts` → two hits:

- `src/farmbench/engine/livestock-cohorts.ts:1019` — `void missedMilkingFactor(Math.min(3, missedSessions));`
- `src/farmbench/engine/livestock-cohorts.ts:1020` — `void mastitisSccUplift(cow.scc ?? 100, 0);`

Both callees are **synchronous** pure functions (`dairy-operations.ts:77` and `:518`), not promises. The gate correctly ignores them; they are dead computations rather than floating promises (F1). There are no `void <asyncCall>()` sites in `src/`.

## Proposed changes

F1 in [findings-and-fixes.md](findings-and-fixes.md). No promise suppression is proposed.
