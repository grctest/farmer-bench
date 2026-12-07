# Stage 3 - Best and worst conditions

## Stage question

Does `greenhouseDiseaseFactor` rise from persisted humidity/temperature/wetness and actually reduce yield or quality, does `advanceGreenhouseNight` apply overnight temperature and disease progression, and does `buildObservation` publish setpoints, current climate, disease pressure and the next enabling tool before the crop is lost?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Disease factor rises above 78% humidity | `src/farmbench/engine/greenhouse-climate.ts:215-227` (`MOLD_HUMIDITY_THRESHOLD = 78`) | source-verified | Confirmed |
| Beneficial releases reduce the factor | same, `biological = min(0.5, releases*0.15)` | source-verified | Confirmed |
| Night integrates outside weather and drifts humidity | `src/farmbench/engine/greenhouse-climate.ts:432-453` | source-verified | Confirmed |
| Degree-hours accumulate | `src/farmbench/engine/greenhouse-climate.ts:469` | source-verified | Confirmed |
| Disease factor feeds harvest quality | `src/farmbench/engine/agronomy.ts:1664` (`greenhouseSettlementDiseaseFactor` inside `fieldPestQuality`) | source-verified | Confirmed |
| Disease factor feeds transplant health | `src/farmbench/engine/transplants.ts:449` (`advanceTransplantNight`) | source-verified | Confirmed |
| Status publishes disease factor and next tool | `src/farmbench/tools/registry/greenhouse.ts:234-251` | source-verified | Confirmed |
| Status and settlement use different factor functions | status `greenhouseDiseaseFactorForDay`; settlement `greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:265-289`) | source-verified | **Mismatch (GH-M2)** |

## Full trace

1. **Public tool** - `manage_greenhouse action=status`; night is engine-driven.
2. **Schema** - status reads no arguments except optional field scoping (status returns all fields).
3. **Handler** - status maps seams at `greenhouse.ts:219-253`.
4. **Engine mutation** - `advanceGreenhouseNight` rewrites humidity, degree-hours, fault and release records (`greenhouse-climate.ts:390-495`).
5. **Scheduler/Night** - called from `labor-system.ts:510`; transplant health advances separately in `advanceTransplantNight`.
6. **Observation** - `greenhouseAlerts` (humidity/fault/pest/scout) plus status fields.
7. **Ledger/NAV** - energy debit per night (see stage 4); disease itself has no ledger line, its effect is quality/quantity at harvest.
8. **Invariants** - humidity 0-100, degree-hours >= 0, sticky 0-40.

## Source-verified specifics and gaps

- Best case (warm, ventilated, low humidity, beneficials active) lowers the disease factor; worst case (closed/heat, high humidity, pest outbreak) raises it and reduces grade/quantity through the quality path.
- `greenhouseDiseaseFactor` is **not** cosmetic: it multiplies `fieldPestQuality`, which feeds crop quality, and it drains transplant health nightly.
- **Gap GH-M2**: the status tool does not include the degree-hour/cold-night term that settlement applies, so the agent sees a lower disease pressure than is actually charged at harvest. This is the prompt's documented G2-02 caveat, still open.
- No wetness term exists; the factor is humidity plus degree-hours only.
