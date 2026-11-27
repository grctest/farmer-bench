# Verification record — Compaction-and-trafficability farmer

## What was verified

- All 230 source symbols cited by the prompt were checked for a declaration at the cited path by a static read-only scan of `src/`; all declarations present at cited paths (11 transient I/O misses confirmed on retry).
- File/symbol citations in the stage documents and findings are source-verified against the code as read during this audit.
- Design intent was taken from the focused `lat.md/` sections named in the prompt; those describe intended behavior and are not proof of runtime success.

## Symbol status

All cited soil, tile-drainage, tillage, crop-operation, soil-grading, work-window and scheduler symbols resolved; no moved or absent symbol.

## Not probed (explicit)

No runtime probe, no `bun test`, no check chain, no CLI dispatch, no live provider. All conclusions are source-derived.

## Stale, moved or absent symbols

No stale cited symbol; no runtime profitability claim.

## Non-modification

No files outside compaction-trafficability-farmer/ were written. Source, tests, catalog, configuration, `lat.md/`, golden/reference artifacts, and other audit folders were not modified.
