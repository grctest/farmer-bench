# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Partially functional — mechanics present, economics
unestablished; runtime not probed.
**Evidence class:** source-verified. No runtime probe.

## Scope

Reconcile a fixed-seed 365-day `sunflower_flowers` year (seed/plug, N/P/K,
lime, protection, hive, flower-cutter, crew, cooler, packaging, freight, graded
bunch sale, receivables, inventory, NAV), test repeatability over a second
season, and prove guard paths fail safely.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Cost stack | `flower-enterprise.ts#flowerEnterpriseBudget` / `#flowerEnterpriseObservation`: revenue from `crop_sales` postings, labour from `flowerCutLabour.postings` + labour ledger, cooler allocation across crops by bunch activity, packing from value-added batch packaging, cull loss from disposal postings; every line carries ledger posting ids or labour keys | source-verified |
| Revenue | `settleFloristDemand` / `sell_direct` post `cash`/`crop_sales`; `salePostings` filters by crop memo suffix | source-verified |
| Ledger | `postLedgerEntry` used on cut labour, disposal, cooler build/operating, seed/fertilizer/spray; `cashCents` recomputed from the ledger | source-verified |
| Inventory / NAV | `harvestToInventory` sets lot `valueCents`; `scoreFarmRun` sums `lot.valueCents` into inventory NAV; unsold flower lots are part of NAV | source-verified |
| Harvest summary | `upsertHarvestSummary` per field/crop-year; retention 4 years | source-verified |
| Second season | `phenology.ts#flowerCutCycleForYear` resets `cutsThisYear` at a new crop year; `fieldHistory` written once per crop-year at the final cut (shared Sclerotinia seam), so a flower -> sunflower sequence raises rotation pressure | source-verified |
| Repeatability | seeded demand draw (`flowerDemandSeed` via `uniform` on `marketing`), deterministic decay (`lastFlowerDecayOrdinal`), replay-stable settlement keys; `flowerDemandRolloverSnapshot` pins counters/cull/settlement keys | source-verified |
| Guard paths | early cut refused (`CROP_NOT_MATURE`), no cooler (`COOLING_REQUIRED`), over-capacity (`COOLER_FULL`), warm/no cooler decay, cull refused at florist channel, bunch refused at bushel outlets, caller price/grade ignored | source-verified |
| Runtime | **Not probed.** No fixed-seed 365-day run, no live model, no `bun test` | n/a |

## Verified reality

- The accounting chain is complete in source: every cost line and revenue line
  resolves to the same ledger, the cost stack sums, and flower lots are in NAV.
- The cost stack proves the hive cost is charged and the bunch revenue is
  tracked; whether the hive pays for itself depends on the provisional numbers
  and cannot be proven from source alone (F-02 also notes hives do not lift
  grade).
- Second-season cut counters and the shared Sclerotinia history survive the year
  boundary; field history is written at the final cut.
- The 365-day terminal-state / no-harness-fault claim is **not verified**.

## Findings carried in

- F-02, F-07, F-08 affect the economic reconciliation (grade, demand cap,
  cooler capacity).

## What a runtime probe would need

A fixed-seed (record the seed), ruleset, opening scenario and 365-day horizon
run that: buys seed/plug, plants, reaches `flowering`, builds the cooler, books
`harvest_field` with `flower_cutter` + crew, holds all bunches, sells graded
bunches, disposes culls, and finishes a second season — plus negative probes
(early cut, no cooler, over-capacity, bad revenue/grade args).
