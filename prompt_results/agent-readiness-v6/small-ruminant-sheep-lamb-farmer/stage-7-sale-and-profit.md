# Stage 7 — Sale and profit

Stage verdict: Not verifiable from source — outlet gates and settlement are traceable, but no fixed-seed 365-day margin, second shear/sale cycle, or terminal-state probe was run.

## Scope

`sell_product` wool/lamb, `process_livestock`, live `manage_livestock` sell/auction/processor_delivery, `send_to_processing`; standstill/quarantine/withdrawal/certificate parity, caller-price rejection, lb/head/kg integrity, processor capacity, cash vs receivables, and NAV.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`, `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` | source-verified |
| Provider schema / fallback / aliases | `product`/`qty`/`unit`/`head` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; caller prices ignored | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | all live sale outlets call `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Engine mutation | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; processor slot scheduling | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, `#assertApiaryContracts`; integer quantities | source-verified |
| Observation | `get_herd_status`, `get_welfare_report`, processor queue reads | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`livestockSaleGate` enforces arrival standstill, quarantine, withdrawal, and movement-certificate prerequisites on live-animal, auction, product, and carcass outlets; product sales settle cash at catalog/grade prices with caller price ignored.

## Negative / guard path

Blocked sales return specific codes (`STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CERTIFICATE_REQUIRED`, `WITHDRAWAL_BLOCKED`) with enabling tools; duplicate ids and non-integer quantities are rejected.

## Unresolved checks

- No fixed-seed 365-day sheep margin, no second shear/sale cycle, and no terminal-state/harness-fault probe.
- Shear relief loss from F12-02 affects condition/health economics but is unmeasured.

## Source citations

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/scoring.ts#computeDetailedNav`

## Findings

No new source defect at this stage. Economic result: not verifiable; technical result: partial.
