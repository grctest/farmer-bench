# Stage 3 — Compliance gate

Question: does `deadStockCompliance` non-compliance mutate state or only log a notice?

## What works

- **source-verified** Non-compliance is not notice-only: `disposalCompoundingNight` accrues a growing cash charge (base 1,500 c, ×1.5 per late day, cap 30,000 c), moves neighbour standing through the complaint path, and seeds an outbreak on the `disposal.avian` stream (`livestock-husbandry.ts:1510-1560`; constants `DISPOSAL_COMPOUND_*`).
- **source-verified** The status helper also reports a fixed `LATE_DISPOSAL_FINE_CENTS` 15,000 fine with a `DISPOSAL_LATE` code (`livestock-husbandry.ts:1439`, `:1490-1500`).
- **source-verified** Each charge is rooted to a death via `disposalSettlementKey(herdId, movementId)` so it posts once per death.

## What is broken

- **source-verified** The fixed 15,000 fine is reported by the status helper but the Night compounding is the actual posting; whether the fixed fine ever posts depends on the caller, and the two amounts can disagree.
- **source-verified** The standing cut has no published magnitude in the readout.

Fix: one authority for the late-disposal fine (either the fixed or the compounding charge) and disclose the standing delta.
