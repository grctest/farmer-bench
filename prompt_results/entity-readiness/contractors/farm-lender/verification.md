# Verification - farm lender

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/lender.ts`: `REVIEW_WINDOW_OPEN_DAY = 1` (38), `REVIEW_WINDOW_CLOSE_DAY = 30` (41), `OPERATING_LINE_DUE_DAY = 275` (44); day-275 rollover package logic (877, 1121).
- `src/farmbench/engine/info-network.ts`: `farm_lender` advice row (0.72, 0.15, 0c, 2 days, 0.5 h, no sale conflict).
- Credit/lien machinery (`src/farmbench/engine/credit.ts`, `lender.ts#lienSaleGuard`) was read in earlier passes.

## Not verified

- The exact operating-line draw/repay mechanics and covenant test details in this session.
- Any economic outcome (no probe).
