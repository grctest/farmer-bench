# Verification record — Herd-work-day farmer

## What was verified

- All 230 source symbols cited by the prompt were checked for a declaration at the cited path by a static read-only scan of `src/`; all declarations present at cited paths (11 transient I/O misses confirmed on retry).
- File/symbol citations in the stage documents and findings are source-verified against the code as read during this audit.
- Design intent was taken from the focused `lat.md/` sections named in the prompt; those describe intended behavior and are not proof of runtime success.

## Symbol status

All cited symbols resolved. The prompt warns the efficacy owner is livestock-husbandry.ts not application-constraints.ts — confirmed: drenchEfficacy is declared at livestock-husbandry.ts:865 and re-exported/consumed from there.

## Not probed (explicit)

No runtime probe, no `bun test`, no check chain, no CLI dispatch, no live provider. All conclusions are source-derived.

## Stale, moved or absent symbols

No stale or absent cited symbol. Prior reports did not establish second-cycle or profitability behavior; none is claimed here.

## Non-modification

No files outside herd-work-day-farmer/ were written. Source, tests, catalog, configuration, `lat.md/`, golden/reference artifacts, and other audit folders were not modified.
