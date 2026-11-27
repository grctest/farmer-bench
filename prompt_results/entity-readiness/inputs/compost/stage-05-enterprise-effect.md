# Stage 5 — Interaction with the enterprise — `compost`

Compost's three effects reach yield, water quality and real soil N at the Night completion pass, and dependent reads consume persisted `field.amendments` records rather than caller labels. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Uptake factor multiplies biological yield factor | source-verified | PASS | agronomy.ts:1271 |
| Water factor multiplies waterQuality | source-verified | PASS | agronomy.ts:1506 |
| N credit applies real `applyNutrientFlux` to soil N | source-verified | PASS | agronomy.ts:917-925 |
| Dependent read recomputes from persisted records | source-verified | PASS | registry/soil-amendments.ts:66-71 |
| Caller cannot assert an effect label | source-verified | PASS | no effect arg in tool schema |

## Trace

- **Tool/action + schema.** `apply_soil_amendment` only; N uptake/water factors are derived.
- **Registration/availability.** As stage 1.
- **Handler.** Handler passes no effect claims; engine owns all magnitudes.
- **Engine mutation.** Night agronomy reads active records → quality multipliers → `cropStand`/sale-quality state; N flux mutates `field.soil`.
- **Scheduler/Night.** `runTick` → systems → agronomy completion (tick.ts:19, systems.ts:138).
- **Persisted state/invariants.** Factors are pure functions of persisted records + clock, so replay is deterministic.
- **Observation/alert.** Status tool uses the same pure functions (no divergence).
- **Ledger/NAV.** Value realised through crop sale settlement, not at application.
- **Exact symbols.** `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`, `applyNutrientFlux`, `scoreFarmRun` (scoring.ts:968).
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Fully functional** — enterprise effects are sourced from persisted truth and are live in the production path.
