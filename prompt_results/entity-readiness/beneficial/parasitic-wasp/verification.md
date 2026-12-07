# Verification - parasitic wasp release

## Method

Source-first audit of the current tree (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- Profile: corn_rootworm, 0.4 efficacy, 2,600c/acre, 25 days.
- Suppression = `max(0.4, 1 - strongest)` = 0.6 at full efficacy; consumed by agronomy's crop-relevant suppression.
- 6-active-release cap, winter kill, validation codes and ledger posting.

## Not verified

- Any runtime effect or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
