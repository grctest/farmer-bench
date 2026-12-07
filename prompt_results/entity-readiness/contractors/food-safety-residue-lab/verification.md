# Verification - food safety residue lab

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/tools/registry/food-safety-residue-lab.ts`: `run_residue_test` (55-57), `cancel_residue_test` (259-261), `clear_honey_residue` (308-310).
- `src/farmbench/engine/food-safety.ts`: `RESIDUE_TEST_FINE_CENTS = 30_000` (178).
- Withdrawal windows and the sale gate are shared with the livestock health path (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `livestockSaleGate`), and `get_food_safety_status` is listed in `lat.md/tool-catalog.md`.

## Not verified

- The exact residue-test outcome draw and the fine-posting path (constant verified, handler not traced).
- Any economic outcome (no probe).
