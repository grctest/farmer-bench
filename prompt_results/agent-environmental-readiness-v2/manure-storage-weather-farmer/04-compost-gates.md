# Stage 4 — Compost gates

**Question:** does finished compost pass setback and winter gates only with a state-issued variance, with a caller boolean ignored?

**Source-verified — partially; this is the lens's main break.**

`src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (lines 789-903) does enforce several real gates: it refuses an uncured windrow (`NOT_READY`), an unknown field, and any failure from `soil-amendments.ts#applySoilAmendment`; it runs `manureSetbackCheck` from `manure-application.ts` and, on breach, multiplies efficacy and records a violation; it computes nutrients from the windrow's own feedstock species via `calculateManureNutrients` and applies scaled N/P/K through `soil.ts#applyNutrients`. There is **no variance boolean argument** on the function, so a forged caller flag is ignored by construction — that half of the contract holds.

**The break:** the winter check at line 847 is `isWithinProvisionalWinterManureBan(clock.day)` — the legacy calendar-only Dec 21–Apr 1 rule — which applies an unconditional `efficacyFactor *= 0.5` and records a `manure_window` violation. The calibrated authority `manureWinterSpreadAssessment` (with liquid-CFO/500-AU applicability, snow/frozen inputs and an `emergencyVariance` result) and the state-issued check `manureVarianceActive` are **never called from this path**. Their only live consumer is the separate `apply_manure` handler in `src/farmbench/tools/registry/manure.ts:447-482`.

`lat.md/environmental-systems.md#Manure storage and valorization` states that winter setback exemptions for finished compost come only from a state-issued variance via `manureVarianceActive`. Current source contradicts that: a properly filed `emergency_dnr_variance` in `extendedSystems.manureVariances` cannot lift the compost cut, so an agent that pays for and files a variance still loses half the nutrient value.

**Also relevant to `lat.md/weather.md#Daily weather`:** neither the compost path nor `manureWinterSpreadAssessment` consumes daily snow/frozen weather; the calibrated assessment accepts `snowCoverCm`/`groundFrozen` inputs but its live caller (`registry/manure.ts`) derives the ban from calendar day and AU, not from generated weather.

**Verdict:** setback and "caller boolean ignored" work; the state-variance exemption documented for compost is missing. **Fix:** in `applyFinishedCompost`, replace the calendar check with `manureWinterSpreadAssessment({ cropYearDay: clock.day, nutrientBasis, animalUnitCapacity: manureStorageAnimalUnits(state), snowCoverCm, groundFrozen, emergencyDnrVariance: manureVarianceActive(state, clock.yearIndex) })` and gate the 0.5 cut / violation on `assessment.prohibited`.
