# Verification - lacewing release

## Method

Source-first audit of the current tree (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- Profile: soybean_aphid + corn_rootworm, 0.3 efficacy, 2,200c/acre, 35 days.
- Cap 6 active releases; active-only counting across years.
- Suppression floored at 0.4 from the strongest active release; consumed by agronomy's crop-relevant suppression which reaches field pest quality.
- Release validation, optional input-lot consumption, cash charge and ledger posting.

## Not verified

- Any runtime effect or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
