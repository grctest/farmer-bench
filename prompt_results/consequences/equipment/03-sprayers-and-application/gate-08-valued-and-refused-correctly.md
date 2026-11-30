# Gate 8 — Valued and refused correctly (sprayers and application)

Every crop, product and asset outlet consumes the same residue, grade, safety and condition truth; no caller label or weaker outlet launders it.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale/auction consume condition quote, not caller price | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Registration/availability | Label and tank-mix refusals precede any priced bypass | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` |
| Handler | Fouling-style refusal pattern blocks dirty dispatch | `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct` (shared refusal pattern) |
| Engine mutation | Residue/efficacy persist into lot grading via multipliers | `src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`, `#storageEfficacyFactor` |
| Scheduler/Night caller | Grounded machines cannot be rebound | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Persisted state | Contamination factor persists per hygiene record | `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` (committed-artifact) |
| Observation/alert | Exit-grade pattern discloses dockage before outlet commitment | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (committed-artifact), `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Recovery action | Repair gain/net keep post-recovery price honest | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents` |
| Buyer/disposal gate | Severe-residue handling rides grade/dockage; dedicated refusal code not verified | MISSING — dedicated residue REFUSAL code (see F-S4) |
| Ledger/NAV settlement | Forced liquidation uses persisted truth | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially holds — outlets consume persisted truth and no laundering path was found, but severe residue resolves through dockage rather than a dedicated refusal gate (see F-S4).
Evidence class: source-verified.
