# Stage 4 — Sale gates

## Stage verdict

Partially functional. The authoritative gate is shared by four tool call sites and covers standstill, quarantine, withdrawal, certificate and deadstock codes, but earlier handlers still duplicate parts of the check and caller-controlled capacity/weight can weaken processor acceptance (source-verified; runtime not re-probed).

## Scope

Exercise `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product`: standstill, quarantine, cohort/individual withdrawal, deadstock and certificate parity, rejection rollback and enabling-tool guidance.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Gate-using handlers at `src/farmbench/tools/registry/animal-care.ts:666,862`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:458`, `src/farmbench/tools/registry/markets.ts:948`; `process_livestock`/auction via depth handler. | source-verified |
| Provider schema / fallback / aliases | Gate codes never accepted from callers; `manage_livestock` admits `animalIds`, `certificateId`, `head`/`headCount`. | source-verified |
| Dispatcher validation | `validateToolArgs`; rejected calls return `rejected` status via `toolStatusForCode` (`src/farmbench/tools/registry-types.ts:332-350`). | source-verified |
| Handler | Each outlet calls `livestockSaleGate` and forwards `gate.code`, `daysRemaining`, `pathogen`, `withdrawalTicksRemaining` and a certificate hint (`markets.ts:953-979`). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (:121-197) order: arrival → quarantine → `saleGateForHerd` → `certificateForHerd`; `#postEvasionFine` posts a bounded fine for unreported evasion. | source-verified |
| Scheduler / Night caller | Disease/arrival clocks advance in the Night domain passes. | source-verified |
| Persisted state / invariants | `herd.movements`, `herd.disease`, `herd.treatments`, individuals/cohorts; `assertLivestock` and `assertStateInvariants`. | source-verified |
| Observation | `get_herd_status.standstill/withdrawal`, `get_livestock_movements`, `get_observation` alerts with enabling tools. | source-verified |
| Ledger / NAV / scoring | Rejections post nothing except the deterministic evasion fine; accepted sales post once. | source-verified |

## Positive path

A cleared herd passes all outlets with the same `OK` code and a `certificateId`, so routing choice cannot bypass paperwork.

## Negative / guard path

Early arrival → `STANDSTILL_BLOCK`; quarantine → `QUARANTINE_BLOCK`; mixed withdrawal → `COHORT_MIXED_WITHDRAWAL`; deadstock → `DEADSTOCK_NOT_SALEABLE`; no certificate → `CERTIFICATE_REQUIRED`; gate calls return unchanged state.

## Citations

`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#postEvasionFine`; `src/farmbench/tools/registry/animal-care.ts:666,862`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:458`; `src/farmbench/tools/registry/markets.ts:948`.

## Stage findings

- No new sale-gate parity defect confirmed for live-animal/product outlets; PA-01 remains the capacity-side guard weakness at stage 2.
