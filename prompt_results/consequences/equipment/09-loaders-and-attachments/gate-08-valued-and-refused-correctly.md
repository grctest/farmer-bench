# Gate 8 — Valued and refused correctly

Loader and attachment sale, collateral and damaged-output paths consume the same condition truth, but misuse/overload history never enters quotes so no caller can upgrade or be penalized on that basis.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale and auction tools quote from persisted condition | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Registration/availability | Auction settlement registered on the sale path | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Handler | Resale value degrades monotonically with condition | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Engine mutation | Gross auction realization derives from the same quote | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` |
| Scheduler/Night caller | No Night path mints value from damaged machines | `src/farmbench/engine/scoring.ts#computeNav` |
| Persisted state | Condition/history persist into every quote | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Observation/alert | Refusal/quote basis is the persisted condition | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Recovery | Post-repair condition (not pre-damage) prices the sale | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal | Forced-sale path cannot launder condition | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Sale proceeds settle once without NAV compounding | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

MISSING — misuse/overload/contamination history in valuation: because the gates in
`src/farmbench/engine/application-constraints.ts#constructAttachmentGate` never fire,
abused machines quote identically to correctly used ones at equal condition.

Verdict: Partial
Evidence class: source-verified
