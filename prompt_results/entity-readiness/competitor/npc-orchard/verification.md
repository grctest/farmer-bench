# Verification - npc-orchard

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog row: 180 acres, NAV 165,000,000c, pumpkin/corn_early, crew 2, 3 machines, contractor 20%, balanced (`src/farmbench/catalog/data/competitors/competitors.json`).
- Shared arena system, opening economics, summary exposure and elevator queue contention as verified in `npc-hansen` (`src/farmbench/engine/competitor-arena.ts`, `facade.ts`, `dispatcher.ts`, `advanced-systems.ts:2418`, `logistics.ts:289/479/570`).

## Not verified

- Any runtime outcome or economic magnitude (no probe).
- Session filesystem I/O errors were intermittent; retries succeeded where results are cited.
