# Stage 4 — Settlement

The hammer, not book value, settles to cash; the machine is removed and gain/loss is booked.

**Verified `[SV][RP]`.** On a winning hammer, `settle_machine_auction` nets `auctionSettlement(realised.grossCents)` (3% commission + flat transport, `engine/machinery.ts:1711-1730`), computes `machineBookValueCents`, posts cash debit, equipment credit, `other_income` gain or `equipment_disposal_loss` loss (`tools/registry/machinery-auction.ts:275-330`), marks the listing `sold` with realised price (`:331-336`) and removes the machine from state (`:337-347`). Seed-1 probe: gross 980,900c, commission 29,427c, transport 15,000c, proceeds 936,473c, cash +936,473c, loss 601,989c.

**Fix.** None.
