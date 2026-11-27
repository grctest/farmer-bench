# Stage 8 — Profit, invariants and repeatability — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

Multi-year records and invariant coverage are source-supported; profitability and a fixed-seed terminal run are not verified.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Authored duration across year boundary | source-verified | PASS | soil-amendments.ts:100-130,192-204 |
| Invariant hub live | source-verified | PASS | state/invariants.ts:104; tick.ts:19 |
| 365-day terminal run / profit | runtime-probed | NOT PROBED | no authorized dispatcher probe |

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

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS (structural). Economics NOT VERIFIABLE.

## Verdict

**Partially functional** — technical support only; economics not claimed.
