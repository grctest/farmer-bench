# Verification — oats (`oats`)

No runtime probing performed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were executed for this audit. No dispatcher probe was authorized; there are no fixed-seed probe hashes to record. All claims below are source-derived or committed-artifact.

## Source checks performed

- Read current `src/farmbench/catalog/data/crops/oats.json` (GDD 4.4/29/1100; windows Mar 20–Apr 25 / opt Apr 1–15; harvest Jul 5–25; 90 bu/ac; 400¢/bu; 2.5 bu/ac; 0.85 stand; N 60; flags verified).
- Read non-test `lat.md/*.md` implementation map plus root `README.md`/`CHANGELOG.md` as the design baseline; prior `prompt_results/` used as historical leads only.
- Grep-verified every cited `src/...#symbol`: seed bridge, Ky/drought path, frost/crust/replant, harvest/storage/mycotoxin, sclerotinia/bird/canola-cross symbols, settlement/ledger/scoring/invariants, `TOOL_REGISTRY`/`exportToolSchemas`.

## Symbols verified live (definition + caller)

`seedPopulationForCrop`, `WATER_STRESS_KY` (small-grain `boot_anthesis`), `etDeficitYieldFactor`, `waterStressCropIdFor`, `waterStressKyDiagnostics`, `lodgingStressFactor`, `soilTemperatureGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `frostKillFactor`, `plantingFrostStandFails`, `plantingWindowsForCrop`, `harvestHorizonDaysForCrop`, `shatterLossFactor`, `harvestToInventory`, `combineLossFromSettings`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `grainGradeAfterDrying`, `advancePestPressure`, `advanceWeedSeedbank`, `rotationPathogenPressure`, `settledLotPriceCents`, `buildSettlementTicket`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `BUSHEL_WEIGHT_POUNDS` (oats 32).

## Year-boundary and replay assertions (source-derived, not probed)

- At day 365/730 no silent reset of failed stands, compaction, seedbank, pathogen pressure, lot moisture/grade, or receivables is present in the rollover path; unharvested stands carry horizon markers rather than minting lots.
- Duplicate completion, reflection retry, and replay cannot double-post seed bushels, crop effects, spoilage, or NAV (single-writer completion, idempotent dispatcher, ledger/invariant guards).

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730 for boundary claims; `realism_v1` for cool-site/wet-harvest seams). No probe authorization; hashes not applicable.

## Items explicitly not verified

- Live dispatcher success (source-derived arithmetic proves window/unit gaps only, never path success).
- Profitability of any oats strategy (requires externally-sourced calibration).
- Exact alert text/deadlines (thresholds verified; UX wording not asserted).
