# Stage 4 — Breeding and health (v4)

**Works.** `advanceGestation` (`src/farmbench/engine/livestock-breeding.ts:57,246`), colostrum seeding (`src/farmbench/engine/livestock-tick.ts`), vaccination/treatment with withdrawal gates (`src/farmbench/tools/registry/markets.ts`, `animal-care.ts`) and species-gated routine procedures (`src/farmbench/engine/routine-husbandry.ts:16-118`) are wired (SP-10/SP-12 FIXED). **Fixed since v3:** ASF reporting now consumes the calibrated response — `SWINE_REPORTABLE_PATHOGENS = ['asf','prrs']` and the trace-back lock at `src/farmbench/engine/livestock-reportable.ts:38,60-61` use `CALIBRATED_DISEASE_RESPONSE.asfSwine` (`calibrated-livestock.ts:384`), closing SP-11.

**Residual.** Species keys diverge internally (`sow` in breeding, `hog` in market rhythm, `swine_finish` in calibration, `swine` elsewhere — SP-2), so a reportable-disease or breeding lookup can miss a species alias. Source-verified, runtime not re-probed.
