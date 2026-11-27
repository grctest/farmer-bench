# Step 2 — Generated determinism

**Source-verified**: `scripts/generate-api-manifest.ts#manifest` imports `../src/farmbench/index.ts`, takes `Object.keys(api).sort()`, and returns `{ schemaVersion: 1, exports, fingerprint: canonicalHash(exports) }`. The generator is deterministic: no timestamps, no hashing of object values, no file-order dependence. `--check` compares the serialized text byte-for-byte to `src/farmbench/api-manifest.json`; without `--check` it writes the file.

**Runtime-probed** (in-memory regeneration, no file written):

```
manifest identical: true
export count: 1008
fingerprint: f26148c93a1078292e5e2cc094985192623d04bbc98aef1472e126835c9f583b
```

`bun run api:check` → exit 0, "public API manifest matches 1008 exports". `bun run api:barrels` → exit 0.

## Does a barrel/symbol change fail the gate?

- **Root additions/removals**: yes — the regenerated fingerprint/name list differs from the checked-in manifest, so `api:check` fails.
- **Engine facet divergence**: yes, bidirectionally — `scripts/check-api-barrels.ts:29-45` compares `public-engine.ts` vs `public/engine.ts`.
- **Ops-only export**: yes — `opsExtra` check at lines 47+.
- **Ops-surface deletion**: **no** — the gate checks only names present in ops but missing from root, and the manifest covers only the root. A symbol removed from `ops-surface.ts` while still reachable through `public/runner.ts`-style aliases remains in both gates' passing sets.
- **Type-only export**: no — `Object.keys` sees runtime values only.

## Conclusion

Generated determinism holds and the root surface is pinned. The gap is one-way ops coverage, not nondeterminism. Proposed fix in `findings-and-fixes.md`.
