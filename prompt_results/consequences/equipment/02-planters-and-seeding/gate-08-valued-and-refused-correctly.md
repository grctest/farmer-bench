# Gate 8 — Valued and refused correctly (planters and seeding)

Crop lots plus planter sale/collateral consume the same population, contamination, safety and condition truth; no caller label upgrades them.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale/auction consume condition quote, not caller price | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Registration/availability | Wrong binding refused at activation | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (`IMPLEMENT_INCOMPATIBLE`) |
| Handler | Fouling refusal blocks dirty dispatch regardless of labels | `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct` refusal predicate |
| Engine mutation | Contaminated lot identity persists into grading/sale | `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`, `src/farmbench/engine/crop-completion.ts#seedLotExitGate` |
| Scheduler/Night caller | Grounded machines cannot be rebound to active orders | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Persisted state | Grade/efficacy multipliers read persisted pesticide/storage truth | `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`, `#sprayEfficacyMultiplier` (coupling pattern) |
| Observation/alert | Exit gate outcome disclosed before outlet commitment | `src/farmbench/engine/crop-completion.ts#seedLotExitGate` |
| Recovery action | Repair gain/net keep post-repair price honest | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents` |
| Buyer/disposal gate | Auction and forced liquidation use persisted truth | `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Lot and equipment settlement post once to NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
