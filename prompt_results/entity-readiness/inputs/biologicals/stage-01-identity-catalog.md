# Stage 1 — Identity and catalog — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

`AMENDMENT_PROFILES` entry `mycorrhizal_inoculant / seed_treatment` resolves with 2,600¢/acre uptake 1.12 (120 d) and 1,500¢/acre uptake 1.05 (60 d); current source also ships a validated catalog product in `soil_amendment.json` — the engine-only premise in the prompt is stale.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Engine profile values | source-verified | PASS | soil-amendments.ts:25-62 |
| Catalog product with integer cents + unit + provenance | source-verified | PASS | catalog/data/products/soil_amendment.json; products.ts:73-103,177-193 |
| Price authority duplicated (engine const vs catalog) | source-verified | FINDING | soil-amendments.ts:29-61 vs soil_amendment.json |

## Trace

- **Tool/action + schema.** `apply_soil_amendment` (fieldId/field_id, amendmentId/amendment_id); rate is profile × acres, never caller-supplied.
- **Registration/availability.** `soilAmendmentToolEntries` merged once into `TOOL_REGISTRY` (registry.ts:149,578-644); duplicate names throw; `providerVisibleTools` hides placeholders only (736-738); `availableToolsForState` applies phase/domain gates (714-733).
- **Handler.** `isAmendmentId` gate; catalog product not referenced by the application handler.
- **Engine mutation.** Profile constant is sole price authority (soil-amendments.ts:183-185).
- **Scheduler/Night caller.** `runTick` (tick.ts:19) → systems.ts:138 → agronomy completion pass (agronomy.ts:917,1271,1506).
- **Persisted state/invariants.** `field.amendments` with absolute ordinal window (soil-amendments.ts:100-130); `assertStateInvariants` (state/invariants.ts:104).
- **Observation/alert.** `get_amendment_status` (registry/soil-amendments.ts:49-74) + `amendmentAlerts` wired at observe-views.ts:269.
- **Ledger/NAV.** One posting at application; value realised via crop quality at sale; `scoreFarmRun` (scoring.ts:968).
- **Exact symbols.** `AMENDMENT_PROFILES`, `applySoilAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`, `postLedgerEntry`.
- **Evidence class.** source-verified; runtime not probed (no dispatcher probe authorized).

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — identity is live; duplicated price authority and catalog SKU without consumer are recorded (F-01/F-02).
