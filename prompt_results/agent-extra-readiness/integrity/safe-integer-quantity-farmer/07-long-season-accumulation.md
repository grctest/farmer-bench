# Stage 7 — Long-season accumulation

Question: does a fixed-seed year of accumulated conversions avoid fractional or unsafe values?

## What works

- Ledger cash and posting amounts are safe integers by construction (bigint rounding, explicit guards), and the hub rejects unsafe money on every commit.
- Unit conversions use half-even rounding to safe integers.

## What is broken or missing

- Mass lots drift fractionally: a kg lot consumed by the care/consultation/nutrition paths gets a two-decimal remainder, and a fractional spot sale leaves `lot.quantity - take`. Over a season these remainders accumulate in inventory rows. Whether any of these states ever commits depends on the hub contradiction (F1) - if the writers are reachable, the run fails at commit; if the hub is too strict only in theory, then all fractional writers are unreachable dead paths. Either outcome is a defect.
- No probe could settle it here because no Bun runtime is installed.

## Evidence

- Source-verified: `storage-logistics.ts` lines 880–912; `care.ts` line 676; `consultation.ts` line 1010; `invariants.ts` lines 1468–1474.
