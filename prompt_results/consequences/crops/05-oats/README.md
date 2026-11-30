# Consequence audit — oats (`oats`)

Source-only consequence analysis of neglected, delayed, mistimed, unharvested, or mis-stored oats. Fresh analysis against current source; prior reports treated as historical leads only.

## Overall verdict: Partially functional

Core neglect chains (early frost at boot, drought at boot, wet harvest, damp-bin mould, never harvesting) mutate persisted state, spread through real callers, survive boundaries, and settle through one grade/price truth. Two advisory-alias guardrails remain open (Low). No Critical or High findings.

## Technical-support result: Functional (core chains live)

Plant/replant debit 2.5 bu/ac on the 32 lb/bu basis via `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; stand/frost via `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` and `src/farmbench/engine/timing-curves.ts#frostKillFactor`; drought via `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (small-grain `boot_anthesis` 1.3) surfaced by `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; harvest via `src/farmbench/engine/harvest.ts#harvestToInventory` (grain plus at-most-one straw lot; nurse-crop termination mints no grain); storage via `src/farmbench/engine/drying.ts#binEntryAllowed`, `#mycotoxinRiskIndex`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#binSpoilageLossBu`, `#binMixingSpoilageShare`; settlement via `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` into `src/farmbench/engine/elevator.ts#buildSettlementTicket`; durability via `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Economic result: Partially functional (not verifiable as profitable)

The 90 bu/ac ceiling at 400¢/bu, 2.5 bu/ac seed cost, and drying/spoilage docks all post exactly once, but catalog provenance is `confidence: low` throughout and no committed profitable-reference artifact exists. A source-only audit cannot convert a technically complete chain into a profitability claim. Evidence class: committed-artifact.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for year-boundary claims; `realism_v1` for cool-site and wet-harvest seams). Runtime behavior NOT re-probed: no dispatcher probe executed, no tests/lint/typecheck/`lat check`/full checks/providers run.

## Evidence classes used

`source-verified` (read + caller-checked in current source), `committed-artifact` (catalog/JSON thresholds), `historical` (prior audits, used as leads only). No `runtime-probed` claims are made.

## Gate summary

| Gate | Verdict | Key symbol |
|---|---|---|
| 01 Triggerable and reachable | Pass | `registry-work-order-planting` plant/harvest/store tools |
| 02 Immediate and stateful | Pass | `harvestToInventory`, `seedPopulationForCrop` |
| 03 Progressive and bounded | Pass | `etDeficitYieldFactor`, `grainNightShrinkLoss` |
| 04 Propagating | Pass | `rotationPathogenPressure`, `advancePestPressure` |
| 05 Persistent | Pass | `advanceWeedSeedbank`, lot moisture/grade |
| 06 Observable and actionable | Pass | `buildObservation`, frost/drought/mould alerts |
| 07 Recoverable at real cost | Pass | `estimateDrying`, replant/spray/disposal |
| 08 Valued and refused correctly | Pass | `settledLotPriceCents`, `buildSettlementTicket` |
| 09 Settled and durable | Pass | `postLedgerEntry`, `computeNav`, `assertStateInvariants` |
| 10 Repeatable and economical | Partial | second season terminates; economics externally sourced |

## Coverage caveats

Oats identity: GDD 4.4/29/1100, plant Mar 20–Apr 25 (opt Apr 1–15), harvest Jul 5–25, 90 bu/ac at 400¢/bu, seed 2.5 bu/ac, stand 0.85, N 60 lb/ac, flags `stubble_crop`/`storage_sensitive`/`straw_yielding`, water peak boot. Grain-handling profile verified: test weight 32 lb/bu, safe storage 12–13%. Advisory aliases (`waterStressFactor`, `lodgingLossFactor`) are documented advisory-only in current source and are not live multipliers. Nurse-crop comparison confirms termination mints no phantom grain/straw lot.

## Links

- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`
