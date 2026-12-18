# Stage 4 — Precision water

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days · **evidence class: source-verified**.

**Stage verdict: Partially functional.** VRI settlement arithmetic is correct and the paired-fertigation rollback is atomic, but the provider schemas under-advertise the core arguments of all three tools (F27-02), so a schema-driven agent cannot express them. This is the most material "Exposed" failure for this persona.

## Resolved since prior audit — F27-01 (prompt claims still open; source says fixed)

The prompt's implementation note says: *"Still open (High): F27-01 — `settleVariableIrrigation` acreage-weights zone depth but charges rights for the full ordered millimetres, so two equal zones receive half the paid water."* **This no longer reproduces in current source.**

- Current `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` (L101–125) returns `appliedMm: round(appliedMm * 1000)/1000` **for every zone** (L120), with `effectiveMm = appliedMm * factor` (L121) and `acres: zoneAcres` (L122). There is no acreage division of the applied depth.
- `applyIrrigateCompletion` weights the *effective* mm by acreage for the whole-field soil value (`water-rights.ts:1893–1901`) and writes per-zone soil water from `zone.effectiveMm * deliveryFactor` (L1961–1972). Volume/energy charge uses the unweighted `appliedMm` over `order.acres` (L1911–1932) — the whole pass is charged, exactly as the current doc comment states (variable-irrigation.ts L95–99).
- Git evidence (historical lead only): commit `2bd5e8f9c` changed the old `zoneMm = appliedMm * zoneAcres / totalAcres` to full depth per zone. Current source is the post-fix version; the prompt's note is stale.
- Consequence: neutral zones (factor 1) receive the full pass; a zone explicitly set to factor 0.5 receives half the root-zone water because the *agent chose 0.5*, not because of an acreage-weighting bug. Saved water is not double-counted: the charge is always full applied mm, so VRI factors never reduce or re-credit rights.
- **Resolution class: source-verified.** No regression test was run (operator forbids tests).

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler → engine mutation | Settlement / rollback | Observation | Evidence class |
|---|---|---|---|---|---|---|
| Per-zone multipliers bounded, duplicates rejected | `set_variable_irrigation`, phase `M/A/E` | `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` order 146 (L250–290), domain `field_work`; no available gate | `setVariableIrrigation` (variable-irrigation.ts L136–165): `UNKNOWN_FIELD`, ≤6 zones, factor 0.5–1.5, duplicate zone via `Set`, unknown zone via `Object.hasOwn(known, zoneId)`; deletes stale `vriSettlement` | Writes `field.variableIrrigation`; `withIrrigationSettlement` clears on next set | Provider schema **omits `rates` and `field_id`** (F27-02) | source-verified |
| Acreage-weighted whole-field factor | internal `variableIrrigationFactor` | live caller `water-rights.ts:1903` when no zones | Bounded mean 0.5–1.5 (L79–93) | Legacy path only; per-zone path authoritative | — | source-verified |
| VRI settlement | internal `settleVariableIrrigation` | live caller `water-rights.ts:1890` | Full depth per zone, effective = depth × factor (L114–124) | `vriSettlement` persisted; zone `soilWaterMm` written at completion | `get_field_status` via budget view | source-verified |
| Noisy sensor advice | `schedule_irrigation`, order 146.5 | `crop-animal-expansion.ts` L292–345 | `sensorIrrigationAdvice` → `assertIrrigationOrderGates(createIrrigateWorkOrder)` | Error ±12mm × noise, probe narrows; hidden moisture not published | `observedMoistureMm`, `noiseMultiplier`, `confidencePct` | source-verified |
| Paired orders atomic with rollback | `schedule_fertigation`, order 147 | `crop-animal-expansion.ts` L347–443 | irrigation via `createIrrigateWorkOrder` + gate (L358–365), persisted check (L376–389), fertilizer via `createFertilizerWorkOrder` from `irrigated.state` (L390–398) | failure returns **original pre-irrigation `state`** with `irrigationOrderRolledBack:true` (L409–428); success returns both order IDs/statuses (L429–441) | Both legs retain independent scheduler status | source-verified |
| Caller zone map cannot fabricate moisture | — | — | `resolveWaterCallerInput` echoes moisture readings as ignored (`water-rights.ts#WATER_CALLER_INPUT_HANDLING` L1542–1551) | Settlement reads persisted soil + rights | Notice `WATER_CALLER_INPUT_IGNORED` | source-verified |

## Complete trace

1. `set_variable_irrigation` handler (crop-animal-expansion.ts L259–288) coerces `rates[]` entries, calls `setVariableIrrigation(state, fieldId, rates)`, and returns `{state, code:'OK', data:{rates}}` or the engine code. Engine validates against `irrigationZoneIds` (management zones first, else realism zones, variable-irrigation.ts L43–53).
2. At irrigation completion, `settleVariableIrrigation(field, appliedMm)` is called with the *clamped* applied depth (water-rights.ts L1890). With zones present, whole-field `effectiveMm = Σ(zone.effectiveMm × zone.acres)/Σacres × deliveryFactor` (L1893–1901); without zones, `appliedMm × deliveryFactor × variableIrrigationFactor(field)` (L1903). Charge uses `appliedMm × order.acres` regardless of VRI factor (L1911–1932).
3. `sensorIrrigationAdvice` (sensor-irrigation.ts L239–268): seeded draw on `sensors` stream, `errorMm = (draw*2−1) * 12 * noise`, `observedMoistureMm = max(0, waterMm + errorMm)`, `advisedMm = clamp(deficit to 50)`, returns observed/noise/confidence only. `advanceSensorDriftNight` (L101–155) widens error 0.02/day until priced `recalibrateSensor` (3,500c) writes drift down; live Night caller `machinery-system.ts:682`.
4. `schedule_fertigation` creates the irrigation order first with default `mm = 5` (crop-animal-expansion.ts L362) and the shared gate; then books fertilizer from `irrigated.state` with default `rateLbPerAcre = 0` (which `createFertilizerWorkOrder` rejects unless a planned prescription supplies a rate — registry-work-orders.ts L1449–1466), so an under-specified call fails closed and rolls back.
5. `planFertigationZoneRates` validates zone batches (precision-agronomy.md L37); fertilizer completion is dispatched by `crop-completion.ts:1760–1762` to `applyFertilizerWorkOrder`; irrigation completion by L1769–1771.

## Findings at this stage

- **F27-02 [High]** — provider schemas: `set_variable_irrigation` omits `rates` and `field_id`; `schedule_fertigation` omits `mm`, `productId`, `rateLbPerAcre`. Cause is `mutationToolArgKeys` word-matching (registry.ts L392–413) against descriptions that never say "rate", "product" or "mm". Dispatcher validation accepts them via `validationSchemaFor` (broad domain schema), so they are direct-call reachable but not schema-discoverable — a schema-driven agent (the benchmark's AI mode) cannot set VRI rates or a fertigation product without guessing undeclared keys. Fix/regressions in `findings-and-fixes.md`.
- **F27-01 [resolved]** — see subsection above; not counted as an open finding.
- Verified no defect: `rates` factor bounds, duplicate zones, unknown zones, zone-map moisture fabrication, and paired-order rollback all fail safely.
