# Gate 08 — Valued and refused correctly

Gate 8 requires that next-year buyers consume the same carried grade, hold, withdrawal and standing truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Rotation grade | Next-year grading reads carried rotation truth | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` |
| Standing price | Next-year price reads carried standing | `src/farmbench/engine/community.ts#communityStandingMultiplier` |
| Butcher refusal | Butcher still refuses carried disease or withdrawal | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Withdrawal | Withdrawal block reads the carried episode | `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Evasion fine | Unreported-move evasion still fines | `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` |
| Lot grade | Stored-lot grade follows into buyer settlement | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Collections | Due collections settle on carried terms | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` |
| Liens | Liens and receivables persist into terms | `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Replacement gap2 | After herd replacement the gate may miss the carried episode | MISSING — `herd-replacement episode migration writer` |
| Forced NAV | Forced-liquidation NAV reads carried debt | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partial

Evidence class: source-verified
