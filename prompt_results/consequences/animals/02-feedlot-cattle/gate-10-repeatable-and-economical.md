# Gate 10 — Repeatable and economical

## Trace tuple

| Element | Summary | Source symbol | Evidence |
|---|---|---|---|
| Second batch | finish, deliver, rebuy under cap | `processorDeliveryAcceptance` (`livestock-processing.ts:964`), cap `livestock-constants.ts:56` | source-verified |
| Guard safety | bounded rates, integer head, cash-clamped fines | `dailyMortality` (`livestock-reserves.ts:196`), `livestock-sale-gate.ts:344` | source-verified |
| Support cost | yardage, commission, feed, vet posted separately | `auctionSale` (`livestock-processing.ts:677`), `herd-health-programme.ts:364` | source-verified |
| Failure isolation | herd without detail seam keeps legacy path | `livestock-tick.ts:1865` | source-verified |

## Verdict

Not verifiable end-to-end. Bounded and defensive from source, but no 365-day run was executed, so terminal-state reachability without harness faults is asserted from structure only.
