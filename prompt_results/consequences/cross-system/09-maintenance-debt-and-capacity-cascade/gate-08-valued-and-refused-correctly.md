# Gate 08 — Valued and refused correctly

Repair, resale, auction, and collateral consume the same persisted condition and history; caller price cannot mint value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Repair pricing | quote from persisted condition only | src/farmbench/engine/machinery.ts#repairQuoteCents |
| Dealer pricing | dealer quote from same condition | src/farmbench/engine/machinery.ts#dealerRepairQuoteCents |
| Net NAV | net NAV bars caller-supplied value | src/farmbench/engine/machinery.ts#repairNetNavCents |
| Sale quote | resale from residual condition/history | src/farmbench/engine/machinery.ts#machineSaleQuoteCents |
| Auction path | auction settles from same truth | src/farmbench/engine/machinery.ts#auctionSettlement |
| Collateral guard | pledged units need lien release | src/farmbench/engine/lender.ts#lienSaleGuard |
| Caller attestation | caller condition/price discarded | src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs |
| Custom-hire gate | settled work cannot be reclaimed | src/farmbench/engine/finance.ts#isCustomWorkSettled |
| Cancel parity | one terminal cancel kind only | src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder |
| NAV settlement | NAV consumes same condition truth | src/farmbench/engine/scoring.ts#computeNav |

Verdict: Pass

Evidence class: source-verified
