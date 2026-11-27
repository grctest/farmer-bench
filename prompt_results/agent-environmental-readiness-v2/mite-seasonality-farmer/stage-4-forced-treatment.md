# Stage 4 — Forced treatment (mite seasonality)

**Intent.** Does treating with honey on the hive condemn lots and dock standing?

**Source-verified chain.** With `force:true` and honey present, `manageBeesTreat` calls `forcedTreatmentCondemnedKg` (`operational-rule-helpers.ts:42-50`) via `forcedTreatmentCondemnsLot(supersOn)` (`:94-96`), zeroes `colony.honeyKg` (`:622`), sets `chemicalResidueViolation` (`:623-625`), books the condemned value as shrinkage (`:648-...`) and subtracts `forcedTreatmentStandingHit() = FORCED_TREATMENT_STANDING_HIT = 5` from honey-buyer standing (`:598-615, 635-646`). The same residue flag drives `apiarySaleBlocked`/`honeyTradeBlocked` at sale. Non-forced treatment takes the legacy path without condemnation (`:582`).

**Verdict:** condemnation and standing hit are real state changes, not flags. No finding at this stage.
