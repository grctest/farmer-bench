# Step 5 — Keep graph gates green

Graph gates could not be executed in this environment (`bun` absent); `tsc --noEmit` and `lat check` pass but enforce neither cycles nor architecture direction nor orphan modules. [runtime-probed / blocker]

`lat.md/code-quality-improvements.md:33` records that `cycles` independently exits 1 on a **71-module engine import cycle** [committed-artifact] — a pre-existing condition the splits must not worsen. `scripts/check-architecture.ts:18-19` documents known upward edges owned by other refactors. [source-verified]

Proposed gate order for the implementation pass (from `package.json#scripts.check`) [committed-artifact]:

```
bun run orphans
bun run unused-exports
bun run cycles
bun run arch
bun run api:barrels
bun run check
```

Rules for the split: add no new upward edge; place shared primitives in existing leaf modules; keep every moved symbol reachable through the same barrel so `orphans` and `unused-exports` stay green.
