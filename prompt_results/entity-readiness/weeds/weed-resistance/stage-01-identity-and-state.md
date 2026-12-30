# Stage 1 — Identity and state

Scope: the weed system is the **herbicide / weeder / hoe ladder and same-mode resistance**.
Confirm the profile/state shape is engine/catalog-derived, bounded, and exposed through
`scout_field` with state-derived numbers rather than caller labels.

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| State fields exist | `FieldState.weedSeedbank`, `FieldState.herbicideCarryover` (`engine/state/field-state.ts` via module augmentation), `FieldState.weedResistance` (`engine/crop-operations.ts:150-168`) | Seedbank/carryover 0..1 plus a per-field mechanical resistance stamp | source-verified | pass |
| Defaults are engine constants | `DEFAULT_WEED_SEEDBANK = 0.15`, `DEFAULT_HERBICIDE_CARRYOVER = 0` (`engine/application-constraints.ts:896,899`) | One default for settlement and observation | source-verified | pass |
| Stage ladder is engine-derived | `WEED_STAGE_SMALL_MAX = 0.25`, `WEED_STAGE_MEDIUM_MAX = 0.5` (`:865,867`), `weedStageFromSeedbank` (`:902`) | small <0.25, medium <0.5, else large; throws on non-finite | source-verified | pass |
| Clean-field floor | `MIN_WEED_SEEDBANK_FOR_PASS = 0.1` (`:874`), gate `tools/registry-work-order-activation.ts:966` | A clean field cannot be charged a no-op pass | source-verified | pass |
| Row-crop geometry | `ROW_CROP_IDS` (`:878-887`), `isRowCrop` (`:911`) | 8 row crops; hoe geometry gate | source-verified | pass |
| Ladder economics shape is catalog-shaped | `WeedLadderRowSchema`, `WEED_LADDER_CATALOG_ROW`, `parseWeedLadderCatalogRow`, `weedToolEconomics` (`:1631-1736`) | Validated row mirrors constants; catalog row overrides when supplied | source-verified | partial (row never loaded — WR-05) |
| Bounded invariants | `assertFieldChemicalState` (`engine/state/invariants.ts:750`) registered as `field chemical` (`:191`) | 0..1 bounds for seedbank/carryover; derived resistance 0..1; stamp field/day/mode/streak validated | source-verified | pass |
| Exposed via scouting | `scout_field` (`tools/registry/field-work.ts:708`), ladder block `:1028-1048` | Publishes `resistance`, `resistanceLimit`, `resistanceVisiblePressure`, cost-ordered `weedLadder` with cost/hours/chemical | source-verified | pass |
| Exposed via field read | `weedRiskView` (`tools/registry/observability.ts:441`), `get_field_status` (`:508`) | `weedRisk`: seedbank, stage, carryover, resistance, 3-season projection, alerts, `advisory: true` | source-verified | pass |
| Exposed via observation | `projectFieldBlocks` weed block (`engine/observe-views.ts:5560-5593`), `fieldRiskProjection` (`:4757`), `fieldDecisionProjection` (`engine/observe-alerts.ts:3856`, `sprayResistance` `:4813`) | Stage band, bounded pressure, rowCrop, hoe injury, next enabling tool, resistance gate, carryover band + days-to-safe | source-verified | pass |
| State-derived, not caller labels | `WEED_RESISTANCE_CALLER_KEYS` echoed as `ignoredArgs` (`crop-operations.ts:146-153,202`) | Caller resistance/mode labels never set the stamp | source-verified | pass |

## End-to-end trace (identity/state)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tool/schema | `scout_field` (`field_work`, phase `*`, no required args, `fieldId/field_id` optional via alias expansion) | source-verified |
| Registration / availability | `TOOL_REGISTRY` (`tools/registry.ts:882`), `providerVisibleTools` (`:1006`), `availableToolsForState` (`:1092`); `scout_field` admitted, phase `*` | source-verified |
| Handler | `fieldWorkToolEntries` → `scout_field.invoke` (`field-work.ts:725`) | source-verified |
| Mutation | Persists a `ScoutingObservation` on `field.scoutingHistory` (capped 12); charges no weed tool cost | source-verified |
| Persisted state | `field.weedSeedbank`, `field.herbicideCarryover`, `field.weedResistance` (optional; written at completion), `state.workOrders` (spray history) | source-verified |
| Invariants | `assertFieldChemicalState` via `assertStateInvariants` (`state/invariants.ts:191`) | source-verified |
| Observation | `weedRisk`, `weedStage/view`, `fieldRisk.resistanceRisk`, `sprayResistance`, `carryover` | source-verified |
| Ledger/NAV | None on read; state only | source-verified |

## Stage verdict

**Pass with one disclosure gap.** The weed state is engine-derived, bounded and exposed through
`scout_field`, `get_field_status` and the tick observation; a caller cannot forge seedbank,
carryover or resistance labels. Two caveats: (a) the mechanical `weedResistance` stamp is not
read by any observation (WR-03), and (b) the catalog-shaped ladder row is never loaded into the
`CatalogBundle`, so `weedLadderSource` is always `constants` (WR-05).
