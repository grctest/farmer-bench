# 58 Stage 2 — Testing (`soil_test`)

Gate verdict: **Partial** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `soil_test` `fieldId/field_id`, `samplingMode/sampling_mode`=`standard\|precision_grid`, `zoneId/zone_id`, declared schema+`samplingConditions` (validated, ignored, echoed `ignoredArgs`) | `fieldWorkToolEntries` order 18, phase `*`, domain `field_work` | inline invoke in `field-work.ts` → `createSoilTestRecord` | appends `field.soilTests[]`; precision_grid also writes `managementZones`+`prescriptions` **immediately** | `settleStripTrialsNight`→`settleSoilTestNitrateCredits` stamps once | `SoilTestRecord{availableAt,costCents,composites,warnings}` | `resultAvailable`, `availableAt`, warnings | debit `professional_fees`/credit `cash` = composites×1500¢ | `tools/registry/field-work.ts:938`; `engine/soil-test.ts#createSoilTestRecord,#soilTestTurnaroundDays,#addSoilTestBusinessDays,#assessSoilTestSamplingConditions,#soilTestResultAvailable` | source-verified | Partial |

Verified: composite cost 1500¢, `max(1,ceil(ac/20))` standard / `/2.5` grid; seeded 1/2/3 business-day turnaround (25/60/15), weekend-skip; sampling conditions state-derived (`soilTestSamplingConditions`), caller values ignored+echoed; nitrate credit null when invalidated, 30-day half-life only under active growth, settled once on Night. Night mutation blocked by dispatcher non-interactive guard (`runner/dispatcher.ts:1207-1227`) despite phase `*`.

Finding L58-4 (Medium): `precisionGridPrescription` is persisted at submission, before `soilTestResultAvailable` — zones/prescriptions readable 1–3 days before the lab result exists. `recommend_lime` gates correctly; the prescription seam does not. Also test id `ST-<field>-<year>-<day>-<count+1>` is count-derived (replay-safe only within unchanged history).
