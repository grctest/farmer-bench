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

## Enhancement pass

Re-verified from current source (read-only; no bash, tests or model provider executed; runtime not re-probed, seed 42 / current ruleset / "standard diversified farm" / 365 days unchanged):

- F-1: `fallNitrogenOrderCheck` still takes caller-only `springPrecipMm` (`work-order-planning.ts:388-429`), forwarded at `registry-work-orders.ts:1642-1644`; `wetSpringRetentionFromHistory` and `precipMmBeforeDay` have no live caller (`nutrient-timing.ts:65-100`, `:106-126`). Confirmed. Also source-verified that `nitrogenRetentionFactor` is now consumed at completion (`crop-operations.ts:516-529`), contradicting the prompt's "not passed as the fourth argument" note.
- F-2: `get_nitrogen_balance` still recomputes (`observability.ts:2639-2669`), still hardcodes `wfps > 0.6`, still uses drainage capacity, and additionally omits `onsetWfps`/`fullWfps` so it runs the 0.6/1.0 defaults (`soil.ts:917-918`) against the live 0.5/0.75 band (`:453-454`). Scope corrected.
- F-3: lens spec unchanged at `lifecycle-drivers-environmental.ts:796-802`. Confirmed.
- F-4: `nitrogenProcessLedger` still confined to `soil.ts` (`:23`, `:646-650`, `:1067-1112`). Confirmed.
- F-5: basis math re-derived; the cap binds at 1.875 mm on a quarter-day update, not 12.5 mm. Number corrected.
- NEW-01: `crop-zone-commit.ts:699-708` omits `nitrogenEfficacy`; `spatial-nutrients-spray-health.ts:551-559` would honour it.
- NEW-02: `crop-operations.ts:508-514` hardcodes `rainMmBeforeIncorporation: 0`; the history helper is uncalled.
- NEW-03: `observability.ts:2632` description vs `:2646-2673` data.

Could not be re-verified: the magnitude of the leaching overstatement and any season-level profit delta (no runtime probe). Stage documents 01-06 were re-read and no stage verdict or material claim is now demonstrably wrong, so they were left unchanged.

Queries used this pass: `wetSpringRetentionFromHistory|precipMmBeforeDay`, `springPrecipMm|wetSpringRetention`, `nitrogenRetentionFactor`, `nitrogenRetentionForApplication`, `fertilizerNutrientApplication\(`, `applyFertilizerToZones`, `nitrogenProcessLedger`, `postNitrogenProcessFlux|seasonMineralizedKgHa|seasonDenitrifiedKgHa|seasonLeachedKgHa`.

Evidence-class summary: source-verified 8 findings (5 original, 3 new); committed-artifact 0; runtime-probed 0; historical 0.
