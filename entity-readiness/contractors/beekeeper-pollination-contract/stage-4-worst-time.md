# Stage 4 — Worst time to engage and window consequences

**Stage verdict: Not functional on the late-accept path.** Accepting once a crop is in bloom (or inside the calendar nectar season) writes a contract that violates `assertApiaryContracts` on the next validated tick, crashing the run. Settlement-risk strings exist but are advisory-only.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Risk strings distinguish real bloom vs. calendar guess | source-verified | `registry-apiary-contracts.ts:103-108` (`crop in bloom`, `projected window elapsed`, `projected bloom from <stage>`), `:176-178` (`calendar bloom fallback`, `nectar season fallback`) | PASS (strings emitted) |
| Late accept after bloom has a defined, non-crashing outcome | source-verified | For `stage==='flowering'`, `startDay = today-7` (`:84-85`); invariant `acceptedDay >= startDay` throws (`invariants-livestock.ts:441-447`) | **FAIL (BP-01, Critical)** |
| Calendar-season accept (day 60–240) is safe | source-verified | `startDay = 60`, acceptedDay ≥ 60 → `acceptedDay >= startDay`, same year → invariant throws | **FAIL (BP-01)** |
| Late accept cannot be backdated | source-verified | Handler writes `acceptedDay = state.clock.day`, no backdate arg (`registry-apiary-contracts.ts:291-292`) | PASS |
| `endDay` closes the opportunity at a phase boundary | source-verified | Settlement fires at Night with `day >= endDay` (`bees.ts:1313-1321`); offers for a used year advance yearIndex (`registry-apiary-contracts.ts:126-128`) | PASS |
| Settlement risk string is recorded and consumed by settlement | source-verified | `settlementRisk` only on `PollinationOffer` (`:30,103,163,176`); no field on `ApiaryPollinationContract` (`bees.ts:263-285`); settlement recomputes `deliveryBasis` (`bees.ts:1401-1406`) | **FAIL (BP-04)** |

## Full trace

- **Public tool/action + exact schema.** `manage_bees action=accept_contract {offerId, hiveCount, fieldId?, cropId?}`; `offers` returns the risk strings. Schema `input-schema-fallbacks.ts:462-463`; validation `dispatcher.ts:1156-1179`.
- **Registration/availability predicate.** M/A/E; no phase-specific accept lock — a wrong-phase call is rejected by the dispatcher tool set, not by a contract-specific code (`dispatcher.ts:479-493`).
- **Handler.** `registry-apiary-contracts.ts:228-324`; the in-bloom branch is reached because `pollinationOffers` still emits an offer when `stand.stage === 'flowering'` (`:93-109`).
- **Engine mutation.** Contract + seams appended (`:312-323`). The contract carries `startDay = today-7` for an in-bloom crop, which is exactly the invalid shape.
- **Scheduler/Night caller.** `endPhase` validates at Night (`facade.ts:305-311`) and `runTick` validates (`tick.ts:102-104`); `assertApiaryContracts` throws `TypeError: pollination contract … is invalid` (`invariants-livestock.ts:447`). Dispatcher commits tool state without invariant check (`dispatcher.ts:1439-1459`), so the fault surfaces on the next tick.
- **Persisted state + invariants.** `assertApiaryContracts` condition `acceptedYearIndex === yearIndex && acceptedDay >= startDay` (`invariants-livestock.ts:441-442`); settlement-shape checks `:461-494`.
- **Observation/alert.** No warning that an in-bloom accept is unsafe; offers advertise `crop in bloom` with no enabling hint to accept earlier.
- **Ledger/NAV settlement.** In-bloom contracts never reach a valid settled state because Night validation throws first.
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-01 (Critical)** — in-bloom / calendar-season accept writes invalid contract state → harness fault at next Night. Fix and regression scenarios in `findings-and-fixes.md`.
- **BP-04 (Medium)** — risk string never persisted/consumed.
