# Stage 1 - Orientation: spray intervals, wet-held lots and residue status

## What the loop needs

Before selling, the agent should see per lot: the grade, the moisture and wet-holding clock, the mycotoxin risk and sample-grade suspicion, any persisted residue result, and the withdrawal clock on livestock products. Design intent: `lat.md/compliance-trade.md` ("Food safety", "Application label checks"), `lat.md/crops.md` ("Crop quality and rotation memory").

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation`; saleable lots are projected in `src/farmbench/engine/observe-views.ts` lines 860-951.
- Published per lot: `grade`, `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `phiViolated` (line 926), `traceable`, `provenanceLotId`, `enablingTool: 'sell_spot'`.
- Persisted residue result is republished on output/processed lots (`observe.ts:3022-3024` from `lot.residueTestResult`).
- Livestock withdrawal clocks: `withdrawalClocks` / `withdrawal` in herd views (`observe-views.ts` lines ~3331-3401, 3466, 3526).
- Wet-holding is advanced nightly by `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:830-852`, called from `market-system.ts:531`) and emits notices when a limit is crossed.
- Compliance requirements (uninspected violations, lot holds, herd withdrawals) are built by `src/farmbench/engine/compliance.ts#complianceRequirements` and published through `get_nmp_status` (documented in `lat.md/compliance-trade.md`).

## What works

The agent can see the PHI flag on a harvested lot, the wet-holding clock and risk index, the traceability flag, persisted residue screens, and herd withdrawal clocks before choosing an outlet. Violations surface as enabling-tool-named requirements.

## What is broken or missing

- The observation shows `mycotoxinRiskIndex` (advisory) but not the resulting grade cap except through `sampleGradeSuspected`; the actual sample grade is applied later in `settlementGradeCapForLot` (`src/farmbench/engine/crop-quality.ts`). The two numbers can disagree when the persisted grade is already worse.
- A failed persisted residue result is visible but there is no enabling tool or cure path in the payload (see Stage 6).

## Fix

Publish `settlementGrade` (the output of `settlementGradeCapForLot`) beside the advisory risk, and attach `enablingTool`/next step to any failed residue result.
