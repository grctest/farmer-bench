# Stage 3 — Application mechanics — `compost`

The published factors are live: uptake 1.04, water +0.08 and N 18 kg/ha amortized over 365 days reach persisted crop and soil state through the Night agronomy system. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Dated record with `durationDays=365`, `untilDay≤730`, `untilYearIndex` | source-verified | PASS | soil-amendments.ts:189-205 |
| `amendmentUptakeFactor` multiplies yield factor | source-verified | PASS | soil-amendments.ts:342-355; agronomy.ts:1271 |
| `amendmentWaterFactor` multiplies waterQuality | source-verified | PASS | soil-amendments.ts:358-369; agronomy.ts:1506 |
| N 18 kg/ha over 365 d × 4 ticks → `applyNutrientFlux` | source-verified | PASS | crop-nutrients.ts:20-52; agronomy.ts:917-925 |
| `applySoilAmendment` itself does not mutate `field.soil` | source-verified | PARTIAL | soil-amendments.ts:219-220 (record-only) |
| Record cap 6, uptake cap 1.2 | source-verified | PASS | soil-amendments.ts:68-71,352-354 |

## Trace

- **Tool/action + schema.** `apply_soil_amendment`; rate is profile-derived (acres × cost), not caller-supplied.
- **Registration/availability.** As stage 1; M/A/E.
- **Handler.** registry/soil-amendments.ts:34-42 → `applySoilAmendment`.
- **Engine mutation.** Record appended; Night pass applies `amendmentNitrogenCreditPerTick` as a real `applyNutrientFlux` applied-N (agronomy.ts:919-925) and multiplies quality factors.
- **Scheduler/Night caller.** `runTick` (tick.ts:19) → systems (systems.ts:138) → agronomy completion pass.
- **Persisted state/invariants.** `field.amendments` with authored duration; expiry computed in absolute ordinals (soil-amendments.ts:100-130).
- **Observation/alert.** `get_amendment_status` recomputes the same factors from persisted records.
- **Ledger/NAV.** One posting at application; value flows to NAV only through crop quality at sale.
- **Exact symbols.** `applySoilAmendment`, `amendmentDurationDays`, `isActiveAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`, `applyNutrientFlux`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Fully functional (application mechanics)** — all three published effects have live consumers; soil N is changed indirectly but genuinely at Night.
