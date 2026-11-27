# Stage 2 — What it actually does versus what it only records

**Stage verdict: Partially functional.** The residue outcome does gate real sales (cash/inventory do not move on a failed screen), and `withPersistedResidueResults` writes a stable per-lot result. But the *sale* gate ignores that persisted result and re-derives a single-lot draw, so the persisted record is observation-only and a multi-lot sale can bypass the aggregate result.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Outcome is consumed by live sale handlers and blocks settlement | source-verified | `tools/livestock/registry-livestock-sales.ts:457-528` (`RESIDUE_REJECTED`, fine + standing hit, no revenue); `tools/registry/markets.ts:637-656` | PASS |
| Result consumed by persisted state | source-verified | `food-safety.ts:271-290` (`withPersistedResidueResults`) writes `residueTestResult` on lots | PASS (write) |
| Sale gate reads persisted truth, not a caller label | source-verified | `livestock-sale-gate.ts:109-129` (`livestockResidueTest`) calls `residueTestOutcome` **without** `persisted`; `registry-livestock-sales.ts:457-462` | **FAIL (FSL-02)** |
| Every saleable lot is tested | source-verified | `food-safety.ts:220-269` (`residueTestAcrossLots` tests all `quantity>0` lots) vs `livestock-sale-gate.ts:115-116` (single lot) | **FAIL (FSL-02)** |
| Failed screen rejects milk/lot with specific code | source-verified | `registry-livestock-sales.ts:517` (`RESIDUE_REJECTED`), milk block `:588-607` (`WITHDRAWAL_BLOCKED`/`SCC_DUMPED`/`COOLER_FAILURE`) | PASS |
| No self-certified negative bypass | source-verified | `residueTestOutcome` seed/product/lot coordinate (`food-safety.ts:147-162`) independent of caller flags | PASS |

## Full trace

- **Public tool/action + exact schema.** `sell_product` (domain `markets`, action `sell_product`, phase `M/A/E`; generated schema admits `product`/`product_id`, `qty`/`quantity`, `lotId`, `channel`, `schedulePickup`, `pickupDay`, per `input-schema-fallbacks.json`), `sell_direct`/`sell_spot`, and `sell_product` routed through `sellLivestockProduct` (`tools/registry/markets.ts`, `tools/livestock/registry-livestock-sales.ts:258`). No action/NOT_FOUND shadow tool for residue.
- **Registration / availability predicate.** `marketsToolEntries` at `tools/registry.ts:149`; `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:493`), so `availableToolsForState` (`registry.ts:498-517`) hides it until `hasDomain(state,'livestock')`.
- **Handler.** `sellLivestockProduct` (`registry-livestock-sales.ts:258-1416`): structural gates (`livestockProductGateBlock:214`), residue test (`:457`), rejection path (`:463-529`), milk block (`:559-609`), inventory deduction across all lots (`:819+`). `markets.ts` `sell_product` invokes `residueTestAcrossLots` and persists results (`:631-648`) before delegating.
- **Engine mutation.** On failure: `recordViolation(state,{kind:'residue_test'})` (`registry-livestock-sales.ts:467`, `engine/compliance.ts:814`), optional fine posting (`:471-501`), standing decrement (`:510-514`). On success: cash via `postLedgerEntry`, inventory removal (`:819+`). Persistence: `withPersistedResidueResults` (`food-safety.ts:272`).
- **Scheduler/Night caller.** Sale handlers run synchronously in dispatcher rounds; no Night lab system. `runTick` (`engine/tick.ts:80-105`) only advances the clock that withdrawal clocks read.
- **Persisted state + invariants.** `residueTestResult` written through a cast (`food-safety.ts:102-104,287`), undeclared in `InventoryLotState` (`state/storage-state.ts:27-59`), unvalidated (`invariants.ts:89`, `invariants-livestock.ts`). `lotHoldUntilTick` declared (`storage-state.ts:58`) but unbounded by invariants.
- **Observation/alert.** `get_residue_status` (`quotes.ts:671-688`) previews `residueTestAcrossLots`; `get_food_safety_status` (`w3-read-tools.ts:375-429`) shows lot lineage/holds. `milk_test` advertises residue but returns none (FSL-05).
- **Ledger/NAV settlement.** Failed screen posts no sale revenue; fine (if cash covers it) posts `fines` debit / `cash` credit (`registry-livestock-sales.ts:473-489`). Blocked lots never enter receivables. `scoreFarmRun` (`engine/scoring.ts`) reads cash from ledger.
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-02 (High)** — sale gate tests one lot while multi-lot sales deduct all; persisted aggregate result ignored. See `findings-and-fixes.md`.
