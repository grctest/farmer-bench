# Stage 7 — Service quality and gates

**Stage verdict: Partially functional.** `residueTestOutcome` consumes persisted treatment/withdrawal and lineage, `herdWithdrawalActive` is honoured in the authoritative livestock gate, and `apiarySaleBlocked` hard-blocks honey. But lineage is a probabilistic risk for raw products (not a hard gate), and the chemical-residue flag does not trigger the apiary block.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Outcome reads real treatment/withdrawal records | source-verified | `matchingWithdrawalActive` (`food-safety.ts:70-90`), `livestock-sale-gate.ts:122-127`, `herdWithdrawalActive` (`:54-62`) | PASS |
| `herdWithdrawalActive` honoured at every livestock outlet | source-verified | `livestock-sale-gate.ts:292-310`; all outlets call it via `livestockProductGateBlock` (`registry-livestock-sales.ts:220`) or `manage_livestock`/`animal-care`/`foundation` gate readouts | PASS |
| `traceabilityComplete` checked at every sale | source-verified | Raw products: only feeds `traceable` risk (`food-safety.ts:247`, `:143-146`); finished goods hard-block (`finishedGoodSaleBlock:329-339`); honey neighbour trade hard-block (`community.ts:229-234`) | **FAIL (FSL-07)** |
| `apiarySaleBlocked` fires on unresolved residue issue | source-verified | Reads only `honeyWithdrawalUntilTick` (`food-safety.ts:397-411`); `chemicalResidueViolation` not consulted | **FAIL (FSL-06)** |
| Gate turns on persisted state, not a notice | source-verified | lot holds derived from `honeyWithdrawalUntilTick` via `honeyLotHoldUntilTick`/`lotHoldActive` (`food-safety.ts:367-383`); apiary withdrawal from `state.apiary` | PASS |

## Full trace

- **Public tool/action + exact schema.** `sell_product`, `sell_spot`, `sell_to_neighbour`, `sell_direct`, `send_to_processing`, `extract_honey`/`harvest honey`, `record_chain_audit`. Generated schemas admit `productId`/`lotId`/`contractId`; no caller flag for `withdrawalActive`/`traceable`/`apiaryBlocked`.
- **Registration / availability predicate.** `marketChannelsToolEntries` (`registry.ts:152`), `communityToolEntries` (`:182`), `apiaryToolEntries` (`:183`), `valueAddedToolEntries` (`:143` for processed goods).
- **Handler.** `honeyTradeBlocked` (`registry-apiary-harvest.ts:35-51`), `neighbourSaleBlock` (`community.ts:214-249`), `finishedGoodSaleBlock` (`food-safety.ts:329`), `livestockProductGateBlock` (`registry-livestock-sales.ts:214`), `value-added-processing.ts:269` (traceability gate on finished-good batches).
- **Engine mutation.** Gates read-only; mutations occur only on the success path (inventory/cash/ledger). `chemicalResidueViolation` is set by forced apiary treatment (`registry-livestock-bees-actions.ts:578-580`) and consumed for grade/standing (`apiary-quality.ts:611`, `registry-apiary-harvest.ts:280,299`).
- **Scheduler/Night caller.** No lab system; `runTick` (`tick.ts:80-105`) advances the withdrawal clock only. `assertApiaryContracts` runs in Night apiary pass.
- **Persisted state + invariants.** `state.apiary[].honeyWithdrawalUntilTick` checked safe-integer (`invariants-livestock.ts:324-326`); chain-audit stage enum includes `residue_test` (`:395`); `residueTestResult` unvalidated (FSL-09).
- **Observation/alert.** `get_food_safety_status` shows `saleBlock`/`holdActive`/`withdrawalActive` (`w3-read-tools.ts:409-435`); `get_apiary_quality` shows `honeySaleBlocked` (`observe-views.ts:703-706`).
- **Ledger/NAV settlement.** Only successful, ungated sales settle; blocked lots do not produce receivables. No test-specific NAV (FSL-10).
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-06 (Medium)** — apiary block ignores chemical residue violation.
- **FSL-07 (Medium)** — raw-product lineage is probabilistic, not a hard gate on every sale.
