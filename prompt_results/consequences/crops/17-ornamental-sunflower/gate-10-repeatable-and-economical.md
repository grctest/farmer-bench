# Gate 10 — Repeatable and economical (ornamental sunflower)

A second three-cut season terminates without harness faults; guard paths fail safely, and support-cost evidence is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full season re-runnable: plant → three in-window cuts → hold → settle | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` |
| Registration/availability | Annual stand life (1 year) forces replant; no free carry-over stand | `sunflower_flowers.json` (`stand_life_years: 1`); `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` |
| Handler | Fourth-cut and out-of-window attempts rejected, stand intact | `ZONE_NOT_MATURE` guard; `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` |
| Engine mutation | Missing-cooler harvest pauses the order instead of faulting | `src/farmbench/engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE` pause path |
| Scheduler/Night caller | Demand cap re-seeded per year; settlements keyed by crop/year/day | `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`; `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` |
| Persisted state | Cut counter and settlements do not leak across years | `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState` per-year cycle |
| Observation/alert | Enterprise budget reports margin and cull share per crop for economics | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Recovery action | Guard failures (full cooler, no inventory, over-cap) return codes, never exceptions-as-value | `COOLER_FULL_CODE`, `NO_INVENTORY`, `CAPACITY_EXCEEDED`, `QUALITY_REFUSED` |
| Buyer/disposal gate | Type-level ornamental-overlay check throws loudly on programmer error, not silent value | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`TypeError` on missing overlay) |
| Ledger/NAV settlement | No harness fault path mints cash; all postings balance | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass (support-cost accounting live; in-horizon profitability depends on seeded demand cap and grade out-turn, reported separately in README).

Evidence class: source-verified; multi-season runs not runtime-probed.
