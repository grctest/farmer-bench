# Stage 6 — Sale interplay

## Stage verdict

Partially functional. The authoritative gate is reused by cull, processing, auction, product and processing-outlet handlers with identical standstill/quarantine/withdrawal/certificate rules and specific enabling codes; caller-controlled certificate labels remain the parity weakness (source-verified; runtime not re-probed).

## Scope

Exercise `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product`: certificate, standstill, quarantine, withdrawal and deadstock parity, plus the enabling recovery tool.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `cull_livestock` (`animal-care.ts:623`), `send_to_processing` (`markets.ts:895`), `sell_product` (`registry-livestock-sales.ts#sellLivestockProduct`), auction/processor via `registry-livestock-depth.ts#manageLivestockDepth`. | source-verified |
| Provider schema / fallback / aliases | No outlet accepts a gate code from callers; cert/standstill values are read from state. | source-verified |
| Dispatcher validation | `validateToolArgs`; rejection codes map to `rejected` via `toolStatusForCode`. | source-verified |
| Handler | Four sites call `livestockSaleGate` and forward `gate.code`, `daysRemaining`, `pathogen`, `withdrawalTicksRemaining` and certificate hints (`animal-care.ts:666,862`; `registry-livestock-sales.ts:458`; `markets.ts:948`). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (:121-197), `#LIVESTOCK_SALE_GATE_CODES` (:18-27); `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`. | source-verified |
| Scheduler / Night caller | Gate clocks derive from clock/movements/treatments; no Night write required. | source-verified |
| Persisted state / invariants | Rejections keep state (except deterministic evasion fine); `assertStateInvariants` guards cash/ledger. | source-verified |
| Observation | `get_herd_status`, `get_livestock_movements`, `get_observation` name the enabling tool (`manage_livestock action=movement`). | source-verified |
| Ledger / NAV / scoring | Accepted sales post once; blocked sales post nothing; `scoreFarmRun` reflects surviving inventory/herds. | source-verified |

## Positive path

After standstill release, a herd with a valid certificate is sold through any outlet with the same gate result and cash posting.

## Negative / guard path

`STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `COHORT_MIXED_WITHDRAWAL`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED` are non-destructive and name the enabling recovery tool.

## Citations

`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/tools/registry/animal-care.ts:666,862`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:458`; `src/farmbench/tools/registry/markets.ts:948`.

## Stage findings

- **MV-02 — Medium:** a caller may label a movement with an arbitrary `certificateId`; the gate still requires a state-owned movement row, but the certificate identifier surfaced to audit/observation is not engine-derived.
