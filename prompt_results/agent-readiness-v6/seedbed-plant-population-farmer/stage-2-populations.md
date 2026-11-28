# Stage 2 — Populations

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/field-work.ts#fieldWorkToolEntries; schema: seed_units/seedUnits, optional targetPopulationPerAcre/targetPopulation | source-verified |
| Reachable | Partially functional | *; M/A/E mutation | source-verified |
| Executed | Partially functional | seedRateSeedsPerAcre (catalog/seed-populations.ts), plantingSeedbedFactor/downForceEstablishmentFactor (engine/crop-interventions.ts); Night caller: Work-order scheduler | source-verified |
| Effective | Partially functional | Population factor capping and out-of-band warnings; seed inventory availability and cost math | source-verified |
| Observable and recoverable | Partially functional | get_field_status population fields; source symbols: tools/registry/field-work.ts#fieldWorkToolEntries | source-verified |
| Settled and durable | Partially functional | Seed cost via ledger; state/invariants: Stand stores populationFactor, not target achieved comparison | source-verified |
| Repeatable and economical | Partially functional | plantingSeedbedFactor consumes population/depth/downforce/saturation; targetPopulation is advisory and the stand persists populationFactor (phenology.ts:164, crop-completion.ts:952) but no targetPopulationPerAcre for observation to compare (SP-01). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | plant_field (*) | source-verified |
| Exact schema (aliases / required / alternatives) | seed_units/seedUnits, optional targetPopulationPerAcre/targetPopulation | source-verified |
| Registration entry (exactly one) | tools/registry/field-work.ts#fieldWorkToolEntries | source-verified |
| Availability predicate | *; M/A/E mutation | source-verified |
| Handler | seedRateSeedsPerAcre (catalog/seed-populations.ts), plantingSeedbedFactor/downForceEstablishmentFactor (engine/crop-interventions.ts) | source-verified |
| Engine mutation | Population factor capping and out-of-band warnings; seed inventory availability and cost math | source-verified |
| Scheduler / Night caller | Work-order scheduler | source-verified |
| Persisted state and invariants | Stand stores populationFactor, not target achieved comparison | source-verified |
| Observation / alert | get_field_status population fields | source-verified |
| Ledger / NAV settlement | Seed cost via ledger | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

plantingSeedbedFactor consumes population/depth/downforce/saturation; targetPopulation is advisory and the stand persists populationFactor (phenology.ts:164, crop-completion.ts:952) but no targetPopulationPerAcre for observation to compare (SP-01). source-verified.

## Findings touching this stage

- **SP-01 [Medium, OPEN]** — Target population is advisory and not observable as an achieved value

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
