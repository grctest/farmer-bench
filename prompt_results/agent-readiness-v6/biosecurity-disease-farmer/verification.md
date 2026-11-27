# Verification record — Biosecurity and reportable-disease farmer

## What was verified

- All 230 source symbols cited by the prompt were checked for a declaration at the cited path by a static read-only scan of `src/`; all declarations present at cited paths (11 transient I/O misses confirmed on retry).
- File/symbol citations in the stage documents and findings are source-verified against the code as read during this audit.
- Design intent was taken from the focused `lat.md/` sections named in the prompt; those describe intended behavior and are not proof of runtime success.

## Symbol status

All biosecurity citation targets resolved; no moved or absent symbol in the cited set. Note the prompt cites a single livestockToolEntries aggregate; current code splits follow-up handlers into registry-livestock-followups.ts, which is the current owner.

## Not probed (explicit)

No runtime probe, no `bun test`, no check chain, no CLI dispatch, no live provider. Outlet-parity and evasion-fine timing conclusions are source-derived only.

## Stale, moved or absent symbols

No stale symbol; the prior audit did not establish current outlet parity, and this audit does not claim runtime success.

## Non-modification

No files outside biosecurity-disease-farmer/ were written. Source, tests, catalog, configuration, `lat.md/`, golden/reference artifacts, and other audit folders were not modified.
