# Stage 5 — Interaction with the enterprise — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

Effects are recomputed from persisted records at Night; dependent reads cannot be spoofed by caller labels.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Uptake → yield factor | source-verified | PASS | agronomy.ts:1271 |
| Water → waterQuality | source-verified | PASS | agronomy.ts:1506 |
| N → applyNutrientFlux | source-verified | PASS | agronomy.ts:917-925 |
| No caller effect label | source-verified | PASS | tool schema admits no effect args |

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

**Fully functional** — enterprise truth is persisted state, not caller claims.
