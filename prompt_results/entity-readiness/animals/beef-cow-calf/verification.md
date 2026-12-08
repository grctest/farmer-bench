# Verification - beef cow-calf

## Method

Source-first audit of the current tree; `plans/` and `deferred/` not read. Named symbols resolved before reading. Verified in this session:

- `BREEDING_WINDOWS.cow = { minAgeDays: 450, minConditionScore: 2.5, gestationDays: 283 }`.
- `thiConceptionPenalty` (bounded 0.15) and `gestationLossProbability` (capped 0.25) with weather passed from `advanceHerdGestation`.
- In-run calving: `advanceHerdGestation` advances on Night, calves when due, and `livestock-tick.ts` records the birth, banks colostrum (`recordHerdBirth`), applies dystocia, and appends birth/death movements. No forced next-year calving was found.
- `COLOSTRUM_WINDOW_DAYS = 2`; `giveColostrum` requires a birth inside the window and a banked reserve.
- `cullClassForHerd` open-cow rule (open status, days open > 90, BCS <= 2).
- Products: beef-calf 150,000c/head; cull-cow 140,000c/head; manure 2c/kg.
- `selectionIndex` (line 238) and `inbreedingCoefficient` (line 259) exist in `livestock-genetics.ts`.
- Growth curve 35/250/550/650 kg, 540 d, FCR 6, lifespan 2,920.

## Not verified

- Calf grade at sale (BC-F06) - `processorDeliveryAcceptance` beef branch could not be read reliably; no probe run.
- Sire EPD -> calf weight/grade consequence (BC-F04).
- Profitability or a full 365-day run.
- The session's filesystem intermittently returned I/O errors; retries succeeded where the result is cited, and nothing was inferred from an unreadable file.

## Enhancement pass

Re-verified against current source (all source-verified; runtime not re-probed):

- BC-F01: `advanceHerdGestation` returns `daysSinceBirth: 0` with `head: herd.head + litter` on the dam herd (`livestock-breeding.ts:331-343`); the tick increments it one per Night (`livestock-tick.ts:998-1001`); growth reads it (`livestock-tick.ts:549-553`, `livestock-cohorts.ts:274`, `livestock-detail-tick.ts:260-261`). Severity raised to High because the breeding-readiness gate uses it (`registry-livestock-husbandry.ts:320-371`, `advanced-reproduction.ts:97-125`) and `BREEDING_WINDOWS.cow.minAgeDays = 450`, so a calved cow is locked out of re-breeding for ~450 nights.
- BC-F03: `cullClassForHerd`'s beef path is the default branch (`livestock-cohorts.ts:1690-1700`) and does not read age, so the cull-threshold claim was corrected; the shared-root consequences are breeding readiness and growth weight.
- BC-F02: `colostrumStatus` exposes `calvesMissed` (`livestock-nutrition.ts:366`), included in `get_livestock_status` (`tools/registry/foundation.ts:364,418`) with an un-fed alert (`:477-485`); `livestock-reserves.ts:254` names colostrum miss. Invalidated.
- BC-F04: traced sire EPDs to birth weight (`registry-livestock-husbandry.ts:384-394`, `livestock-genetics.ts:163-206`), growth (`livestock-genetics.ts:214-235`, `livestock-cohorts.ts:669,1277`) and marbling to calf grade (`livestock-processing.ts:1074-1092`). Resolved.
- BC-F05: `createLivestockSystem` exists at `livestock.ts:368`, wired from `systems.ts:194`. Invalidated.
- BC-F06: `calfCullGrade` (`livestock-processing.ts:1041-1059`) and `calfPreSaleQuote` (`:1061-1099`) are live in the sale outlet (`tools/livestock/registry-livestock-depth.ts:630,762`) and quote tools (`tools/registry/quotes.ts:489`, `tools/registry/foundation.ts:663`). Invalidated.

Queries used: greps for `daysSinceBirth`, `createLivestockSystem`, `processorDeliveryAcceptance|cullClassForHerd|giveColostrum|COLOSTRUM_WINDOW_DAYS|selectionIndex|settleMortality`, `calfPreSaleQuote`, `colostrum`, `selectionIndex`, `epdAdjustedBirthWeightKg|epdGrowthMultiplier|sireGrowthEpdKg`, `calfCullGrade`, `gradeMultiplier`, `breedingReady\(`; reads of `livestock-breeding.ts:230-369`, `livestock-cohorts.ts:1490-1789`, `livestock-tick.ts:540-569,985-1014`, `livestock-sale-gate.ts:625-684`, `livestock-processing.ts:940-1099`, `livestock-genetics.ts:160-369`, `advanced-reproduction.ts:60-169`, `registry-livestock-husbandry.ts:310-389`.

Evidence-class summary: all enhancement-pass claims are source-verified; none runtime-probed, committed-artifact or historical. Not re-verified: fixed-seed 365-day profitability, second-cycle durability, and runtime behaviour of the breeding/calving path.
