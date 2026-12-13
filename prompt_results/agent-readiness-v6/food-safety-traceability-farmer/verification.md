# Verification - food-safety and traceability

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset, `resolveRunConfig`)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed** (source-only audit; no app, dispatcher probe, test suite or model provider was run, per batch rules)

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read food-safety.ts` | `matchingWithdrawalActive:77`, `lotSourceHerdIds:104`, `lotWithdrawalProbe:138`, `residueTestOutcome:200`, `residueTestAcrossLots:301`, `traceabilityComplete:388`, `finishedGoodSaleBlock:420`, `lotConsumptionBlock:858`, `disposeRefusedLot:701` |
| `read livestock-health.ts` | `TreatmentRecord:18`, `recordTreatment:144`, `withdrawalTicksRemaining:175`, `checkLivestockSaleAllowed:201` |
| `grep sourceHerdIds src/` | passed at `registry-livestock-sales.ts:1619`, `value-added-processing.ts:455/558/762`, `quotes.ts:841`, `food-safety-residue-lab.ts:38-42`; walked at `food-safety.ts:144` |
| `read registry-livestock-husbandry.ts:978-1171` | treat handler: precision gate, label floor, overdose extension, animal scope, record persistence |
| `read livestock-husbandry.ts:1034-1374` | `TREATMENT_PRODUCT_RULES`, `RESTRICTED_PRODUCTS`, `assessTreatmentPrecision` incl. unknown-product branch |
| `read livestock-sale-gate.ts` | one gate for live animals; `livestockResidueTest:191` calls `matchingWithdrawalActive` without lineage at `:197-201`; evasion fine posts a payable |
| `read registry-livestock-sales.ts:640-1100` | product gate, lineage, traceability, withdrawal block, residue test, fine posting condition |
| `read value-added-processing.ts:400-980` | `gradedLotSaleGate`, `finishedGoodSaleGate`, inherited withdrawal, batch lineage, chain-audit call |
| `read chain-audit.ts` + `verification.ts:760-940` | state-derived audit status, credit capped at 5,000 and posted once |
| `read operations-log.ts` | `RECORDABLE_OPERATIONS`, `recordCompletedWorkOrder`, caller `scheduler/index.ts:2464` |
| `read w3-read-tools.ts:400-490` | safety status fields; no seeded outcome preview |
| `grep gradedLotSaleGate src/` | invoked at `market-channels.ts:851` and `community.ts:437` only |

## What was not verified

- Full `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` parity for every named tool (registry.ts is 1,115 lines; only the named entries were spot-checked).
- The full dispatcher validation/normalization path for each tool (`invokeTool`, `validateToolArgs`, `fallbackArgKeysFor`).
- Whether every animal-product outlet passes lineage (only the call sites above were confirmed).
- Processor-queue capacity interaction, delivery-window misses and elevator inspection in a real run.
- Any 365-day run, clean or blocked cycle, second-cycle reconciliation, or persona profitability.

## Environment limitations

- None encountered: no mount EIO occurred on any path read for this audit.

## Evidence summary

- 0 Critical, 1 High (FS-01), 2 Medium (FS-02, FS-03), 4 Low (FS-04..FS-08).
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
