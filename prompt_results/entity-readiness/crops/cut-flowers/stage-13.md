# Stage 13 — Profit, invariants and repeatability

**Result: not verifiable** (source-only audit; no fixed-seed run). Gates E/R/X/F/O/S source-pass; P not verified.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | Whole tool surface above; season clock `end_day`/`end_phase`, `get_nav_breakdown`, `get_finance_status`, `get_harvest_summary`/`manage_harvest status`. |
| Cost stack | `flowerEnterpriseBudget` (`flower-enterprise.ts#793`) aggregates ledger-settled bunch revenue and per-crop costs: labour (`flowerCutLabour.postings` + `Flower cut labour` ledger), cooler (shared pool allocated by bunch activity via `allocateCents`/`flowerActivityWeights`), packing (value-added batch `packagingState`), cull loss (`Flower disposal` postings). Each line carries ledger posting ids / labour keys as provenance, and the per-crop rows sum to the posted total (`flowerEnterpriseObservation`). |
| Revenue | `cropRevenueCents`/`salePostings` read `crop_sales` credits from lots settled by `settleFloristDemand`/`sell_direct`; `settledLotPriceCents` enforces grade, rain (currently zero — CF-A3), cold-chain decay, cut count and market quote, so the realised figure is not the catalog paper gross. |
| Ledger / NAV | `postLedgerEntry` double-entry with monotonic `POST-` ids and `accountBalanceCents`; `assertLedgerBalanced` on every state check; `scoring.ts#scoreFarmRun/#computeNav` reads NAV buckets; standing flower value uses `growingCropValueCents` × remaining cuts. |
| Invariants / durability | `assertStateInvariants` validates cut ledger, inventory, work orders, ledger; `assertHarvestSummaryState` validates the four-year harvest summary; `flowerDemandRolloverSnapshot` pins settlement keys/cull/counters; `crop-zones.ts#assertFlowerCutRolloverReplay` pins the day-365/730 cut-cycle replay; `advanceFlowerEnterpriseNight` dedupes notices by event key. |
| Repeatability (source) | A second season is structurally supported: `flowerCutCycleForYear` resets `cutsThisYear` at a year boundary; the final cut clears the stand so the agent replants; rotation pressure reads the bounded field history (`rotationPathogenPressure` with the flower sclerotinia host group); `finalPlantingDay` for flowers is absent (CF-A5) so no insurance void, but the priced slope applies. |
| Guard paths (source) | Early cut → `CROP_NOT_MATURE`; rain → currently no effect (CF-A3); warm/no cooler → `COOLING_REQUIRED`/accelerated decay; over-capacity bunch lot → `COOLER_FULL` at `hold_flowers` (not at cut — CF-A7); unqualified crew → dead specialty path (CF-A1). |
| Economic result | **not established.** The `12,000 bunch/ac × 650 c` reference is a paper gross (`specialtyCropEconomicsBand`, `provenance.economics` estimate/low). Realised revenue is bounded by florist demand 120–480/year and 2,400-bunch direct/cooler ceilings (CF-A2), plus grade and vase-life decay. Neither generic reference profitability nor one seed proves crop profitability. |
| Evidence | **source-verified** for mechanics; **none** for runtime success or profitability. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Full cost stack from posted records | `flower-enterprise.ts#flowerEnterpriseBudget` | source-verified |
| Grade/rain/cold/cut count move realised price | `settledLotPriceCents`, `flowerHarvestGrade`, `advanceFlowerQuality`, `flowerStandHarvestReady` | source-verified (+ rain missing: CF-A3) |
| Second-season stand/counter/rotation persist | `flowerCutCycleForYear`, `assertFlowerCutRolloverReplay`, `rotationPathogenPressure` | source-verified |
| Ledger/NAV post once and survive ticks/year | `postLedgerEntry`, `assertLedgerBalanced`, `scoreFarmRun`, `assertStateInvariants`, harvest-summary retention | source-verified |
| Fixed-seed 365-day flower run reaches terminal state | — | **not re-probed** (operator prohibition; no dispatcher probe authorization) |
| Economic viability demonstrated | — | **not established** (CF-A2) |

**Verdict:** technical support and economic viability reported separately, per the
prompt. No Critical core-loop blocker or money mint found; the open findings are
CF-A1/CF-A2 (High), CF-A3/CF-A4/CF-A5 (Medium), CF-A6/CF-A7/CF-A8 (Low).
