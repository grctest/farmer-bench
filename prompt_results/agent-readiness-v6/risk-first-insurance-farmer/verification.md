# Verification - risk-first insurance farmer

## Recorded inputs

Seed `16`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `createInsurancePolicy`, `aphYieldFromHistory`, `rmaInsurancePremiumCents`, `insuranceSubsidyCents`, `policyDeadlineDay` | `src/farmbench/engine/insurance-engine.ts:277,425,340,497,265` |
| `indemnityCents`, `indemnityCentsFromPolicy`, `settleDuePreventedPlanting`, `insuranceAppealDecision`, `reportCropLossNotice`, `cropClaimReadiness` | `src/farmbench/engine/insurance-engine.ts:361,371,649,798,1063,1128` |
| Prevented-planting Night caller | `src/farmbench/engine/finance/lending-night.ts:113` |
| Insurance Night | `src/farmbench/engine/finance/insurance-night.ts` (settlement; `cropClaimReadiness` at `:310`, `indemnityCentsFromPolicy` at `:268`) |
| Non-crop authority | `src/farmbench/engine/non-crop-insurance.ts:32,101,118,196,272,303` |
| Emergency response | `src/farmbench/engine/emergency-response.ts:40,364,443,622,737,766` |
| Disaster aid | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`; tool `src/farmbench/tools/registry/disaster-aid.ts:87` |
| FSA/insolvency | `src/farmbench/engine/fsa.ts#liquidationPriority`, `#insolvencyRecovery`, `#debtDischarge` |
| Bankruptcy/terminal | `src/farmbench/engine/scoring.ts#bankruptcyReason`, `#terminalSettlementPayout`; `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` |
| Payable wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` |

## What the source establishes

- The defensive loop's named authorities are implemented and reachable, with once-keyed settlement and a single bankruptcy gate.
- Two gates are incomplete: non-crop inspection has no caller, and incident escalation is not preserved.

## What the source cannot establish

- That a defensive strategy ends the year solvent and profitable on a fixed seed.
- Runtime dispatcher success (no probe run).
