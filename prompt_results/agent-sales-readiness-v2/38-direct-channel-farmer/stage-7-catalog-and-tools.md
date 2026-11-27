# Stage 7: Catalog and tools

Does `markets.json` load channel definitions that `marketChannelsToolEntries` exposes?

## Design intent

lat.md/catalog-domains#Products, markets, and finance; lat.md/tool-domains#Registry groups.

## Source-verified evidence

- `src/farmbench/catalog/markets.ts:16` loads `markets.json`; `sell_direct` reads `context.catalog.markets.channels` (`market-channels.ts:385-387`).
- `marketChannelsToolEntries` (`market-channels.ts:137`) is spread into the registry at `src/farmbench/tools/registry.ts:74,164`.
- Provider-facing keys for `sell_direct` in `src/farmbench/tools/input-schema-fallbacks.json` include `channel`, `crop`, `quantity`/`qty` and `lotId`, so the handler args are expressible.

## Verdict

WORKS — catalog records load and the tools are registered with expressible arguments.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
