# Consequence audit — sorghum (`sorghum`)

Source-only consequence analysis of neglected, delayed, mistimed, unharvested, or mis-stored sorghum. Fresh analysis against current source; prior reports treated as historical leads only.

## Overall verdict: Partially functional

All neglect chains are technically consequential, including the drought-hedge thesis: the explicit `sorghum:{overall:0.65}` entry in `src/farmbench/engine/yield.ts#WATER_STRESS_KY` maps via `src/farmbench/engine/yield.ts#waterStressCropIdFor` (`sorghum → sorghum`) to the live `src/farmbench/engine/yield.ts#etDeficitYieldFactor` path — flatter than corn's 1.3. One Medium advisory-alias guardrail and one Low economics-artifact gap remain. No Critical or High findings.

## Technical-support result: Functional

Late-planting frost-tail loss (`plantingFrostStandFails`, `frostKillFactor`), explicit-0.65 drought response, heat above the 38 °C ceiling (`floweringHeatYieldFactor`), wet-grain harvest, damp-bin spoilage (`advanceWetHoldingClocks`, `binSpoilageLossBu`), and 450¢/bu settlement (`settledLotPriceCents` → `buildSettlementTicket`, sorghum's own moisture profile via `grainHandlingCropIdFor`) all resolve through live callers.

## Economic result: Partially functional (not verifiable as profitable)

The biological hedge (0.65 vs corn 1.3) is source-verified, but no committed multi-site artifact proves sorghum beats corn on hot dry sites and loses on good sites after full costs. Catalog provenance is `confidence: low`. Evidence class: committed-artifact (absence).

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for year-boundary claims; `realism_v1` for hot/dry-site and frost-tail seams). Runtime behavior NOT re-probed: no dispatcher probe executed, no tests/lint/typecheck/`lat check`/full checks/providers run.

## Evidence classes used

`source-verified`, `committed-artifact`, `historical` (prior audits as leads only). No `runtime-probed` claims.

## Gate summary

| Gate | Verdict | Key symbol |
|---|---|---|
| 01 Triggerable and reachable | Pass | planting/harvest/store tools; frost-tail + 0.65 drought reachable |
| 02 Immediate and stateful | Pass | `harvestToInventory`, stand/frost mutation |
| 03 Progressive and bounded | Pass | `etDeficitYieldFactor` (0.65), Night shrink |
| 04 Propagating | Pass | `rotationPathogenPressure`, shared header path |
| 05 Persistent | Pass | seedbank, lot condition, debts survive boundaries |
| 06 Observable and actionable | Pass | frost/drought/drydown/grain alerts with enablers |
| 07 Recoverable at real cost | Pass | replant/spray/drying/disposal, bounded + charged |
| 08 Valued and refused correctly | Pass | 450¢/bu truth; no corn repricing |
| 09 Settled and durable | Pass | exactly-once ledger/NAV, replay-safe |
| 10 Repeatable and economical | Partial | terminates; hedge economics need committed artifact |

## Coverage caveats

Sorghum identity: GDD 10/38/1300, plant May 15–Jul 5 (opt May 25–Jun 20), harvest Sep 15–Oct 31, 110 bu/ac at 450¢/bu, 70,000 seeds/ac, stand 0.85, N 100 lb/ac, flags `stubble_crop`/`storage_sensitive`, water peak boot, explicit Ky 0.65. Grain-handling safe storage 13–13.5% verified; no `straw_yielding` flag (grain lot only). Advisory aliases documented in-source.

## Links

- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`
