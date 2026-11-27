# Stage 7 — Long-season accumulation

## Question

Does a fixed-seed year of accumulated conversions avoid fractional or unsafe values?

## Evidence

- **Source-verified:** `kgToLotUnit:219-246` rounds every write back to native whole units; `ledger.ts:185-186` and `financial-report.ts:186-215` assert safe integers on accumulation; the hub rejects unsafe lots at each validated tick.
- **Runtime-probed:** I did **not** execute a full 365-day replay in this audit; the evidence is the seed-1 posting probe (postings 2→3, all values safe integers) plus the hub's fractional-lot rejection. The "whole year" claim is source-inferred, not runtime-probed.

## Verdict

**No observed violation; full-year evidence not gathered.** No separate finding.
