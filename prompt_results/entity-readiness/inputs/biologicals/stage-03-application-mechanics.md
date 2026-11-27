# Stage 3 — Application mechanics — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

Published factors (1.12 / 1.05 uptake, 0 water, 0 N over 120 / 60 days) reach persisted crop quality and real soil N through Night agronomy.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Dated record with authored duration, capped expiry stamp and untilYearIndex | source-verified | PASS | soil-amendments.ts:189-205 |
| Uptake factor multiplies Night yield factor | source-verified | PASS | soil-amendments.ts:342-355; agronomy.ts:1271 |
| Water factor multiplies waterQuality | source-verified | PASS | soil-amendments.ts:358-369; agronomy.ts:1506 |
| N credit per tick via applyNutrientFlux | source-verified | PASS | crop-nutrients.ts:38-52; agronomy.ts:917-925 |
| Record cap 6 / uptake cap 1.2 | source-verified | PASS | soil-amendments.ts:68-71,352-354 |
| 120 d / 60 d authored durations recorded per profile | source-verified | PASS | soil-amendments.ts:44-61 |
| Prepaid seed-applied treatment recorded at planting without double charge | source-verified | PASS | crop-completion.ts:1139; soil-amendments.ts:303-339 |

## Trace

- **Tool/action + schema.** `apply_soil_amendment` (fieldId/field_id, amendmentId/amendment_id); rate is profile × acres, never caller-supplied.
- **Registration/availability.** `soilAmendmentToolEntries` merged once into `TOOL_REGISTRY` (registry.ts:149,578-644); duplicate names throw; `providerVisibleTools` hides placeholders only (736-738); `availableToolsForState` applies phase/domain gates (714-733).
- **Handler.** registry/soil-amendments.ts:27-43 → `isAmendmentId` → `applySoilAmendment`.
- **Engine mutation.** Ledger fertilizer debit / cash credit (soil-amendments.ts:206-218), one dated record appended; no inventory read.
- **Scheduler/Night caller.** `runTick` (tick.ts:19) → systems.ts:138 → agronomy completion pass (agronomy.ts:917,1271,1506).
- **Persisted state/invariants.** `field.amendments` with absolute ordinal window (soil-amendments.ts:100-130); `assertStateInvariants` (state/invariants.ts:104).
- **Observation/alert.** `get_amendment_status` (registry/soil-amendments.ts:49-74) + `amendmentAlerts` wired at observe-views.ts:269.
- **Ledger/NAV.** One posting at application; value realised via crop quality at sale; `scoreFarmRun` (scoring.ts:968).
- **Exact symbols.** `AMENDMENT_PROFILES`, `applySoilAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`, `postLedgerEntry`.
- **Evidence class.** source-verified; runtime not probed (no dispatcher probe authorized).

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Fully functional (mechanics)** — effects are source-live; soil N changes indirectly but genuinely.
