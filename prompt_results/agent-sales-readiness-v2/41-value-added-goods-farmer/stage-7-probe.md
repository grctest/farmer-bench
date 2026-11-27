# Stage 7: Probe

Sell an in-date and an expired lot under `--seed 1`; compare cash and inventory.

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- Static evidence only: `value-added-processing.ts:824-895` sets spoilage and `markets.ts:144-148,171-179` blocks the sale before `sellSpotLot`; no runtime probe completed (README Probe note).

## Verdict

BLOCKED — rejection and posting paths source-verified, runtime delta not observed.

## Finding (MEDIUM)

The requested in-date vs expired seed-1 cash/inventory comparison was not obtained.

**Evidence:** CLI EIO attempts in README; static paths at value-added-processing.ts:824-895 and markets.ts:144-191

**Fix:** On a clean mount, create two `processed_cheese` lots, age one past `shelfLifeDays`, run `advanceProcessingNight`, sell both via `sell_product`, and record cash/inventory deltas.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
