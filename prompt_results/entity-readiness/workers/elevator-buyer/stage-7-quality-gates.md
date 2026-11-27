# Stage 7 — Safety and compliance analogue: moisture, dockage, grade haircuts

Scope: `buyerDispositionForMoisture`, grade table, shrink/dockage, sample-grade rejection, pre-delivery observability.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `settle_elevator` (`M/A/E`), `sell_spot` (`E`), `get_elevator_matrix` (`*`), `quote_elevator_inspection` (`*`). Handlers read `lotId`, `quantityBu`, `inspect`; exported schemas admit `inspect` for `settle_elevator`. |
| Registration / availability | `logisticsToolEntries` (`logistics.ts:491-611,933-1496`), `sellSpotToolEntries` (`markets-tool-sell-spot.ts:78-86`); one registration each. |
| Handler | `settle_elevator` resolves `effectiveGrade` from `lot.grade`, mycotoxin suspect, bin-mixing and inspection reveal (`logistics.ts:1163-1197`), then `settledLotPriceCents` grades the price (`:1201-1235`). `sell_spot` rejects `lot.moisturePct > elevator_severe_moisture_pct` with `ELEVATOR_REJECTED` and a `dry_batch` enabling action (`markets-tool-sell-spot.ts:304-327`). |
| Engine mutation | `elevatorScaleShrink` (`elevator.ts:217-256`), `elevatorDryingFeeCents` (`:175-214`), `crackedGrainDockageCents` (`:304-320`), `binMixingDockageCents` (`:327-344`), `inspectionDefectReveal` (`:629-687`), `binGradeAfterMixing` (`:702-719`). Dockage posts to ledger (`logistics.ts:1322-1341`); grade haircut is embedded in the per-unit price (`:1278-1295`). |
| Scheduler / Night caller | `applyHaulWorkOrder` preserves `harvestReport`, moisture, `originStructureId`, `wetHoldingHours` through the haul (`crop-haul.ts:63-94`) so dockage inputs survive; Night storage shrink/aging in `crop-quality.ts#applyStorageShrink`. |
| Persisted state + invariants | `lot.grade`, `lot.moisturePct`, `lot.harvestReport`, `lot.wetHoldingHours`, `lot.valueCents`; wet-holding clock invariant `invariants.ts:381-403`; price integers via `assertNonNegativeInteger` (`core/money.ts`). |
| Observation / alert | `observe-views.ts:352-407` publishes `grade`, `gradeDiscountRate`, `moisturePct`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `moistureDiscountCents`, `projectedMoisturePct` but **no dockage/cracked/mixing fields or inspection recommendation** (`EB-06`); `quote_elevator_inspection` is a separate read tool. |
| Ledger / NAV settlement | Shrink reduces paid bushels; dockage and drying post `cash`/`marketing`/`storage` entries; NAV reads cash and lot value (`scoring.ts:452-460,508`). |
| Exact source symbols | `elevator.ts#elevatorMoistureDisposition` (347), `#buyerDispositionForMoisture` (373 — alias, no live settlement caller), `#CANONICAL_GRADE_DISCOUNTS` (282), `#gradeDiscountFromPriceCents` re-export via `market-sale-paths.ts#gradeDiscountFromPriceCents` (48), `#buildSettlementTicket` (755); `logistics.ts#settle_elevator` (936); `markets-tool-sell-spot.ts#sellSpotToolEntries` (78, 304-327). |
| Evidence class | source-verified; no runtime probe. Historical F-03 (inspection opt-in) is resolved: inspection now runs unconditionally at settlement (`logistics.ts:1173-1182`). |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → `settle_elevator`/`sell_spot` handler resolves grade, moisture and dockage from **persisted lot** fields (caller grade/price ignored) → engine helpers compute shrink/drying/dockage/disposition → `sellSpotLot` posts graded cash → inspection notice appended on reveal (`logistics.ts:1397-1411`) → observation publishes grade/moisture/mycotoxin (but not dockage) → NAV reads cash and inventory → `assertStateInvariants` enforces wet-holding and integer invariants.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Grade/moisture tools and inspection quote registered. |
| Reachable | Pass | Quality inputs are lot-carried, not caller-forged. |
| Executed | Pass | All dockage/shrink/grade helpers have live call sites in settlement. |
| Effective | **Fail (partial)** | Severe-moisture `reject` disposition is enforced by `sell_spot` but **not** by `settle_elevator`; the prompt's `buyerDispositionForMoisture` has no live settlement caller (`EB-01`, High). A sample-grade/wet lot can still pay through the elevator settlement outlet after reduced price/dockage. |
| Observable + recoverable | **Partial** | Grade/moisture visible; dockage/defect recommendation absent from observation (`EB-06`). |
| Settled + durable | Pass | Dockage and drying post once; grade persists in the ticket lines. |
| Repeatable + economical | Pass (source) | Hidden-defect reveal is seeded and downgrade-only; no runtime re-probe. |

Stage verdict: **Partially functional** — finds `EB-01` (High), `EB-06` (Medium).
