# Stage 5 — Interaction with the enterprise (biochar)

Result: **fully functional**. All claims **source-verified**; no dispatcher probe.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Public tool/action | `apply_soil_amendment` (cause), `harvest`/`sell_*` outlets consume the resulting yield/quality | source-verified |
| Handler → engine | `applySoilAmendment` appends `field.amendments` record | source-verified |
| Effect authority | `src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor` (479–492) and `#amendmentWaterFactor` (494–506), both gated by `isActiveAmendment` | source-verified |
| Consumer | `src/farmbench/engine/agronomy.ts#createAgronomySystem`: uptake multiplies `physicalQualityRaw` (1844); water multiplies `waterQuality` into `advanceFieldCrop` (2011–2016) | source-verified |
| Slow N | `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick` (42–59) amortizes `nitrogenCreditKgHa / (durationDays×4)`; biochar profile N = 0, so no N effect | source-verified |
| Scheduler/Night | `agronomy` tick slot in `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` runs the consumer each phase | source-verified |
| Persisted state | factor read from `field.amendments` + `clock`, i.e. persisted truth, not a caller label | source-verified |
| Observation | `get_amendment_status` and observation `amendmentProfile` publish the same factors | source-verified |
| Ledger/NAV | quality/yield flows to harvest lots and sales, then `src/farmbench/engine/scoring.ts#scoreFarmRun`; soil condition is a book-only overlay with no forced-liquidation asset value (line 910–913) | source-verified |

## Findings of the check

- Effect reaches yield/quality at the correct stage: uptake enters quality at
  harvest-grade computation; water enters crop development via `advanceFieldCrop`. ✔
- Dependent reads consume persisted truth: both factors take `FieldState` +
  `SimClock`, never a caller-supplied `uptakeFactor`/`waterFactor`. ✔
- No caller-labelled "I applied biochar" shortcut exists; only the record counts. ✔
- Scope note: `src/farmbench/engine/varieties.ts#varietiesForCrop/#rankVarieties` and
  `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre/#seedPopulationForCrop`
  exist but are not touched by a biochar application; per the scope guardrail they
  are out of scope and were not audited. Their presence is source-verified.
- Economic consequence (yield gained vs 9,800¢/acre cost) is **not** established by
  source arithmetic — see stage 8 / B-3.

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | effect authorities are exported and called |
| R Reachable | pass | no hidden prerequisite between application and effect |
| X Executed | pass | agronomy system runs in canonical tick |
| F Effective | pass | persisted record changes the intended variable |
| O Observable | pass | factors disclosed in status/observation |
| S Settled | pass | scoring consumes ledger/harvest truth |
| P Repeatable | pass | effect recurs while the record is active |

No findings opened at this stage.
