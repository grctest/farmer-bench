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
