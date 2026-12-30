# Stage 13 — Profit, invariants and repeatability

## Scope

Fixed-seed 365-day cut-flower reconciliation, per-cut budget, invariants, persistence across year boundary, guard paths, and separate technical/economic reporting.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_flower_enterprise_budget`, `get_field_status`, `get_storage_status`, `get_farm_summary` |
| Reachable | pass | budget is phase `*`; all cost lines read ledger |
| Executed | pass (source) | `flowerEnterpriseBudget` aggregates sale postings, `postFlowerCutLabour` postings, cooler allocation, packing, cull loss |
| Effective | partial | budget margin omits seed/plugs, N/P/K, lime, crop protection, machinery/cutter hire, fuel — only labour/cooler/packing/cull-loss (F-12) |
| Observable | pass | `costStack` with posting ids, `marginCents`, `cullSharePct`, `demandCapBunches` |
| Settled/durable | pass | ledger, inventory, NAV; year-boundary resets `flowerCutCycleForYear`; invariants validate cut ledger and flower quality |
| Repeatable | partial | a second season reuses the stand counter reset; guard paths fail safely; economics limited by F-01/F-08/F-11 |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `get_flower_enterprise_budget`; `get_storage_status`; `get_field_status` | source-verified |
| Schema | budget `{cropId, yearIndex}` → `{revenueCents, labourCents, coolerCents, packingCents, cullLossCents, costCents, marginCents, costStack[], cutCount, demandCapBunches, ...}` | source-verified |
| Registration | `src/farmbench/tools/registry/diversification.ts` (order 136.5) | source-verified |
| Availability predicate | phase `*` | source-verified |
| Handler | `flowerEnterpriseBudget` / `flowerEnterpriseObservation` | source-verified |
| Engine mutation | read-only; mutations from sale/cut/night passes | source-verified |
| Scheduler/Night caller | `advanceFlowerEnterpriseNight`; agronomy Night decay; `advanceFieldCrop` year-boundary cut-cycle reset | source-verified |
| Persisted state/invariants | ledger entries, inventory lots, `flowerDemand.settlements`, `flowerCutLabour.postings`; `assertStateInvariants` → `flowerCutLedgerError`, `assertMarketAndFlowerSeams`, `validFlowerQuality` | source-verified |
| Observation/alert | `FLOWER_SETTLEMENT`, `FLOWER_EXPIRED`, `COOLER_FULL`, `flowerCooler` readout | source-verified |
| Ledger/NAV | `postLedgerEntry` for seed/cut labour/cooler/packing/sales/losses; `scoreFarmRun` uses NAV (cash + inventory book value + growing crop via `growingCropValueCents × remainingCuts`) | source-verified |
| Exact symbols | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`, `#advanceFlowerEnterpriseNight`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`; `src/farmbench/engine/tick.ts#runTick` | source-verified |

## Detail

- Gross reference: 12,000 bunch/ac × 650c = 7,800,000c/acre paper gross. It is a paper ceiling, not realised revenue: grade (a/b/c/cull), flowering heat, hail/frost, delay and cold-chain decay all move the realised figure.
- **Cost stack (F-12):** `flowerEnterpriseBudget` sums labour (accrued cut wages + direct cut-labour ledger lines), cooler allocation (`flowerCoolerAllocation`), packing (`valueAdded.batches`) and cull loss (`cullLossPostings`) only. Seed/plug purchase, N/P/K/lime, crop-protection and machinery/fuel/cutter hire are not included in `marginCents`, so the "per-cut budget" understates the real cost of a season (seed alone is 360,000c/ac at 45k seeds × 8c).
- **Realised economics (source-derived, seed `farmbench`, 1 acre):**
  - Four cuts at `flowering` realise ≈0.5 × per-cut potential each → ≈6,000 bunch/ac/season (vs 12,000 ceiling) unless the agent delays cuts toward the window end (F-11).
  - Florist headroom 120–480 bunches for the whole year (F-01); the remainder would have to clear through `flower_cull` at −60% or 25c/bunch disposal.
  - A single early-window cut (≈1,500 bunches) exceeds the 2,400-bunch cooler only if other cuts/prior lots remain; a full-season stock can overflow, and the excess decays at 24 °C (F-02).
  - Seed cost 360,000c/ac + cooler 400,000c (build) + 4 × 48,000c cut labour + always-on cooler energy 900c/day. Without the demand-cap fix the enterprise cannot clear its costs at the catalogue price.
- Invariants / repeatability: the cut ledger, flower grade snapshot, demand settlement keys and cooler condition all validate through `assertStateInvariants`; the cut counter resets at the year boundary and a second season reuses the same rules. Guard paths (early cut, rain, warm cooler, over-capacity lot, exhausted cycle) fail safely in source.

## Status

**Partially functional** — the accounting/invariant/repeatability machinery exists; the cost stack is partial and the economics are not viable as modelled. Evidence: `source-verified`; no runtime probe.
