# Stage 4 - Spray breach

Goal: `contractBloomSpray` prices a bloom spray beside rented hives through standing, fee docket and colony health, not just a notice.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | no dedicated tool; evidence derives from spray work orders |
| Reachable | pass | an active/complete spray order inside the contract window |
| Executed | pass | `contractBloomSpray` scans persisted spray orders with `effectData.kind === 'spray_field'` and applied tick (`lastProgressTick ?? createdTick`) inside the contract window (`src/farmbench/engine/apiary-gates.ts:144-174`) |
| Effective | **partial** | the evidence feeds `beekeeperFallout`/`pollinationSettlementRiskFactor` for the apiary settlement (`src/farmbench/engine/bees.ts:1700-1740`), but no fruit-grade path (`harvestBlock`, `perennialBlockFactor`) consults it, so the orchard lot is not docked | source-verified |
| Observable / recoverable | pass | spray order id returned; pollinator notice path exists |
| Settled / durable | pass | fee factor applied once at settlement | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`; `src/farmbench/engine/bees.ts` contract settlement (1711).

## Findings

- **F106-02 (Medium)** a bloom-spray breach never docks fruit grade.
