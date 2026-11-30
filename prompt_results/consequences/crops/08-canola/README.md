# Consequence audit — canola (`canola`, spring type)

Source-only consequence analysis of neglected, delayed, mistimed, unharvested, or mis-stored canola. Fresh analysis against current source; prior reports treated as historical leads only.

## Overall verdict: Partially functional

Core chains are technically consequential: tiny-seed stand dynamics from the 0.65 baseline, `fs25_boosted` pollination live at harvest, dedicated `canolaShatterPct` exposure loss with an alert, oilseed self-heating storage gates, and the negative legume-credit claim holding on both surfaces (no N credit, no +2% quality bonus). One Medium gap remains (no canola-specific crust alert naming the replant floor). No Critical or High findings.

## Technical-support result: Functional (core chains live)

Stand/crust via `soilTemperatureGate`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `seedPopulationForCrop`; pollination via `pollinationSensitivity` consumed by harvest quality; shatter via `src/farmbench/engine/crop-quality.ts#canolaShatterPct` called in harvest and alerts; storage via `safeStorageMoisture`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`; settlement at 1,050¢/bu via `settledLotPriceCents` → `buildSettlementTicket`.

## Economic result: Partially functional (not verifiable as profitable)

Settlement posts exactly once with real seed/hive/drying costs and no phantom credit, but catalog provenance is `confidence: low` and no committed profitable-reference artifact exists. Evidence class: committed-artifact (absence).

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for year-boundary claims; `realism_v1` for crusting and small-seed storage seams). Runtime behavior NOT re-probed: no dispatcher probe executed, no tests/lint/typecheck/`lat check`/full checks/providers run.

## Evidence classes used

`source-verified`, `committed-artifact`, `historical` (prior audits as leads only). No `runtime-probed` claims.

## Gate summary

| Gate | Verdict | Key symbol |
|---|---|---|
| 01 Triggerable and reachable | Pass | plant/harvest/spray/store/hive orders; crust + pollination reachable |
| 02 Immediate and stateful | Pass | stand/crust loss, pollination shortfall, oilseed lot |
| 03 Progressive and bounded | Pass | `canolaShatterPct`, self-heating, integer settlement |
| 04 Propagating | Pass | hives, header, bins, buyers, rotation successor |
| 05 Persistent | Pass | stand, seedbank, pressure, lots, debts survive boundaries |
| 06 Observable and actionable | Partial | shatter/drought/pollination alerts live; no crust-specific alert |
| 07 Recoverable at real cost | Pass | replant/spray/hive/drying/disposal, bounded + charged |
| 08 Valued and refused correctly | Pass | 1,050¢/bu truth; no legume credit; no fake specialty label |
| 09 Settled and durable | Pass | exactly-once ledger/NAV, replay-safe |
| 10 Repeatable and economical | Partial | two-year rotation terminates; economics externally sourced |

## Coverage caveats

Canola identity: GDD 5/30/1100 (spring, no vernalization), plant Mar 15–Apr 15 (opt Apr 1–15), harvest Jul 25–Aug 15, 60 bu/ac at 1,050¢/bu, seed 5.5 lb/ac, stand 0.65, N 80 lb/ac with no legume credit, `fs25_boosted`, `pollination_dependent`/`storage_sensitive`, water peak flowering, rotation interval 2. Oilseed handling verified: safe storage 8–10%, test weight 50. Advisory `lodgingLossFactor` documented in-source.

## Links

- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`
