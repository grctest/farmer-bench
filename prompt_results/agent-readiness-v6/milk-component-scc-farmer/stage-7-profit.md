# Stage 7 — Profit

## Stage verdict

Not verifiable. Component multipliers, SCC thresholds, dump shares and vet fees reach cash in current source, but no fixed-seed 365-day premium-milk run was executed and committed artifacts publish only scripted-driver profitability.

## Scope

Compare premium, high-SCC, warm-tank, withdrawn and missed-milking strategies through dumped units, realized price, inventory, cash and NAV.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Collect/sale tools M/A/E (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`). | source-verified |
| Provider schema / fallback / aliases | See stages 3 and 6. | source-verified |
| Dispatcher validation | See stages 3 and 6. | source-verified |
| Handler | `collectLivestock`, `sellLivestockProduct`, `manageDairy` recovery and `runHealthDiagnostic` handlers all post real ledger entries. | source-verified |
| Engine mutation | `milkSettlementValueCents`, `tankDumpShare`, `milkSpoilageShare`, `missedMilkingFactor`, `dryOffEconomics`, veterinary 800-cent SCC test. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` Night tank/productUnits pass. | source-verified |
| Persisted state / invariants | Safe-integer milk quantities, unique lot ids, cash/ledger agreement via `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `get_herd_status`, `get_dairy_status`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

A premium-milk season holds SCC low, keeps the cooler working, collects and sells repeatedly, and shows higher cash than a high-SCC/warm-tank control.

## Negative / guard path

High SCC or warm tanks dump units; withdrawals block both collect and sale; missed milkings cut yield; repeated diagnostics add vet cost.

## Citations

`src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents`, `#tankDumpShare`, `#milkSpoilageShare`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json` (committed artifact, no milk-quality band).

## Stage findings

- **MC-05 — Low:** persona economics remain unresolved without a fixed-seed premium-vs-control counterfactual and a published persona band.
