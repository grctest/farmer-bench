# Gate 4 — Propagating

Recovery and residual damage reach sibling lots, cohorts, machines, fields, buyers, insurance and NAV through real callers. Evidence class: **source-verified**.

| Source | Spread | Caller | Persisted evidence |
|---|---|---|---|
| One treated herd | product lots of that species blocked without lineage; scoped animals only with ids | `matchingWithdrawalActive`, `lotWithdrawalProbe`, `saleGateForHerd` | treatments, per-head stamps |
| One contaminated machine | field-wide contamination used as fallback; cleaning recomputes strongest remaining machine | `contaminationFactor`, `cleanSprayer` | machine map + field map |
| One repaired machine | capacity slot restored; paused orders resumed | `capacityResourcesForState`, `completeReadyRepairs` | machine state, resume list |
| One dried lot | post-dry grade at every outlet | `effectiveGradeForLot`, `settledLotPriceCents` | lot moisture/grade |
| One replanted field | new stand under planting-day fitness; prior history stays | `applyPlantCompletion`, `field-history.ts` | field history, stand |
| One culled herd | cohort re-apportionment; movement record | `removeHeadAndValue`, `appendHerdMovement` | herd head/value |
| One residue result | NAV bucket across lots, capped | `environmentalQualityBreakdown` | lot result |
| One insurance marker | policy/year pool | `preventedPlantingClaimKey`, `PaidKey` | funds keys |

Recovery is bounded per asset: cleaning one machine cannot clear another machine's debit because `cleanSprayer` recomputes the field value from the remaining machines rather than zeroing it. The documented exception is the unwired sale-side residue refusal (F11-02).

## Verdict

Gate 4 passes.
