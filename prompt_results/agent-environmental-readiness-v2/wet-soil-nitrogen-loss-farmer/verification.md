# Verification

## Method

Read-only static audit of `src/farmbench` and the non-test `lat.md` docs. No `bash`, no live model provider, no 365-day run was executed here.

## Per-finding evidence

| Finding | Verified by |
|---|---|
| F-1 | Read `fallNitrogenOrderCheck` (`work-order-planning.ts:388-429`), its caller (`registry-work-orders.ts:1631-1672`), and grepped `wetSpringRetentionFromHistory`/`precipMmBeforeDay` (only `nutrient-timing.ts`). |
| F-2 | Read `get_nitrogen_balance` (`observability.ts:2623-2676`) and the live constants (`soil.ts:452-454`). |
| F-3 | Read `COUNTERFACTUAL_SPECS` at `lifecycle-drivers-environmental.ts:796-802`. |
| F-4 | Grepped `nitrogenProcessLedger` (only `soil.ts`); read `postNitrogenProcessFlux` (`soil.ts:1099-1110`). |
| F-5 | Read `nitrateLeachingKgHa` (`soil.ts:492-515`) and the basis argument (`soil.ts:609`). |

## Not verified / limits

- Whether `effectiveDrainageCoefficientMmPerDay` materially overstates leaching on a dry day (F-2) depends on the actual drainage calculation in `updateSoilWithFlux`; the units mismatch is confirmed, the magnitude is not simulated.
- No numeric profit comparison was produced (no execution permitted; F-3 blocks attribution).
- The mass-balance assertion was confirmed to be called in settlement (`soil.ts:652`); it was not exercised against a deliberately unbalanced flux here.
