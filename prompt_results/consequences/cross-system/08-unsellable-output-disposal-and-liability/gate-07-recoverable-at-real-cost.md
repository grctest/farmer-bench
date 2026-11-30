# Gate 07 — Recoverable at real cost

Gate 7 requires that render, compost, bury, test, removal and compliance are reachable, bounded and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Render/bury | Render, compost and bury dispose at cost with no sale value | `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Methods | Disposal methods bound lawful dead-stock paths | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` |
| Test/regrade | Test and regrade re-admit only genuinely sound output | `src/farmbench/engine/food-safety.ts#traceabilityComplete` |
| Comply | Notice compliance stops fines at bounded cost | `src/farmbench/engine/waste-system.ts#noticeFineCents` |
| Rider | Pollution rider bounds extended liability at cost | `src/farmbench/engine/waste-system.ts#activatePollutionRider` |
| Claim once | Timely documented claims pay capped indemnity once | `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` |
| PP once | Prevented-planting pays once per dedupe key | `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` |
| Duty once | Duty charges post once per duty | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| No mint | Disposal creates no NAV credit | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` |
| History4 | Recovery never launders unsound history into premium | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |

Verdict: Pass

Evidence class: source-verified
