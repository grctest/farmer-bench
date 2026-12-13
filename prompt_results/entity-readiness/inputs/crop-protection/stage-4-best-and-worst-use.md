# Stage 4: Best and worst use

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use: correct rate | At or below the label rate the pass keeps efficacy; the label rate is the reference (`src/farmbench/engine/crop-operations.ts:978-1001`). | source-verified |
| Best use: rotation | Alternating modes starts each stamp from its own chemistry, so resistance stays lower (`src/farmbench/engine/application-constraints.ts:1842-1861`). | source-verified |
| Worst use: under-rate | Under-dosing adds +0.15 resistance and is flagged (`src/farmbench/engine/application-constraints.ts:1805-1836, 1849-1854`). | source-verified |
| Worst use: same-mode streak | Repeating one mode compounds +0.1 per pass past the trip (`:1852-1856`). | source-verified |
| Worst use: tank-mix conflict | Antagonism adds +0.05 and loses efficacy (`:1856-1858`; `src/farmbench/engine/agronomy.ts` tank-mix path). | source-verified |
| Worst use: weather/pollinator | Standard mode prices high-wind/pollinator exposure as a violation with an efficacy cut; strict mode hard-blocks (`src/farmbench/tools/registry/field-work.ts:373-374`; `src/farmbench/tools/work-order-label-checks.ts:439-510`). | source-verified |
| Worst use: carryover | Plant-back waits are anchored to completed sprays (`src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`; `src/farmbench/tools/registry/field-work.ts`). | source-verified |
| Duplicate | `duplicateSprayForField` refuses the same product on the same field within the window (`src/farmbench/tools/registry/field-work.ts:439-459`; `src/farmbench/engine/application-constraints.ts:1144-1146`). | source-verified |

## Trace

- Public tool: `spray_field`.
- Engine mutation: resistance stamps (`src/farmbench/engine/crop-operations.ts:209`), residues (`:1329-1364`), pest/weed pressure (`src/farmbench/engine/agronomy.ts:500-730`).
- Persisted state: resistance factors, residue records, plant-back stamps, scouting history.
- Observation/alert: resistance/carryover views and alerts (`src/farmbench/engine/application-constraints.ts`).

## Findings

- **PRO-3 (Medium):** the annual maximum rate is published but never enforced. Every label declares `annualMaxRateLPerAcre` (`src/farmbench/engine/application-constraints.ts:685, 707-764`) and it is surfaced in a read view (`:816-818`), but no booking or settlement path sums the year's passes against it (no other consumer in `src/`). Only the per-pass `maxRateLPerAcre` is checked, and see PRO-1.
- **PRO-1 (High):** over-rate is not hard-blocked on the documented alias (stage 3).

## Stage verdict

**Partial.** Good and bad use differ through efficacy and resistance, but two advertised rate ceilings do not bind.
