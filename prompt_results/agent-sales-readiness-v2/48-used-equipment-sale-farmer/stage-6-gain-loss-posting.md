# Stage 6 — Gain/loss posting

The difference between book value and realized proceeds is booked in balanced ledger entries.

**Verified `[SV][RP]`.** `tools/registry/machinery.ts:1562-1611` computes `gainCents = max(0, proceeds - bookValue)` and `lossCents = max(0, bookValue - proceeds)`, then posts cash debit, equipment credit, `other_income` credit for gains and `equipment_disposal_loss` debit for losses. Seed-1 probe: proceeds 712,500 against book 1,538,462 → loss 825,962, gain 0, cash +712,500. `sellMachine` is called with `cashAlreadyPosted:true` so cash is not double-credited (`engine/equipment-acquisition.ts:96-102`).

**Fix.** None for sale posting. Note that a repair immediately before sale can distort this line via the stage-2 basis mismatch.
