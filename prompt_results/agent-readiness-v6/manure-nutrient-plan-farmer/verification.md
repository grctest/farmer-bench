# Verification record — Manure and nutrient-plan farmer

## What was verified

- All 230 source symbols cited by the prompt were checked for a declaration at the cited path by a static read-only scan of `src/`; all declarations present at the cited paths at audit time (the 11 apparent misses were transient 9p I/O errors and were confirmed present on retry).
- File/symbol citations in the stage documents and findings are source-verified against the code as read during this audit.
- Design intent was taken from the focused `lat.md/` sections named in the prompt; those describe intended behavior and are not proof of runtime success.

## Symbol status

All cited symbols across all 8 prompts were checked in one pass; every one resolved to a declaration at the exact cited file. No stale or absent symbol was found in this persona's citation set.

## Not probed (explicit)

No runtime evidence: no `bun test`, no check chain, no CLI dispatch, no fixed-seed public-dispatcher probe, no live model provider. No operator authorization for a probe was present. All runtime success claims are therefore absent; source-derived arithmetic only establishes reachability and model structure.

## Stale, moved or absent symbols

No moved or absent symbols in the cited set. One stale *finding* (prior MF-01) is recorded above: it asserted unreachability that current source does not support.

## Non-modification

No files outside manure-nutrient-plan-farmer/ were written. Source, tests, catalog, configuration, `lat.md/`, golden/reference artifacts, and other audit folders were not modified.
