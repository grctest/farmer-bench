# Gate 2 — Immediate and stateful (alfalfa)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Establishment is persisted through `alfalfaEstablishmentFactor` (`src/farmbench/engine/crop-quality.ts:574`) and stand age through `alfalfaStandAgeFactor` (595).
- Each cut mints a hay lot with grade/moisture via `harvestToInventory` (`src/farmbench/engine/harvest.ts`), graded by `alfalfaForageQuality` (`src/farmbench/engine/crop-quality.ts`).
- Wet-bale hazard and heating risk are persisted on the lot (`siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts`).
- The +2% follower credit is written through `rotationQualityCreditEligibleSuccessor` (636) into the successor's rotation factor.

Evidence: source-verified.
