# Stage 06 — Interaction with the enterprise it serves (generator / power)

**Intent.** A failed generator must stop powered automation; the missing bridge the prompt requires must exist and consume THIS asset's condition.

| Gate | Current source | Result |
|---|---|---|
| Condition bridge (exists) | `power-system.ts#generatorInfrastructureFactor` (112-123) reads `generator` assets; returns 0 if any `failed` or `conditionPct <= 20` | Pass |
| Consumer | `generatorUsable` (124-141) requires autoTransfer, kW>0, fuel>0, bridge>0 and a `generator_auto_transfer` asset; `powerAvailable` (155-164) checks capacity >= installed load | Pass |
| Fuel burn | `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` (81), `generatorNightFuelLitres` (218-225), `advancePowerNight` (232-281) posts fuel to `utilities` ledger once/night | Pass |
| Low-reserve alert | `lowGeneratorReserveAlert` (605-627) below 2 nights -> `refuel_generator` (mapped in observe-alerts) | Pass |
| Refuel tool | `refuel_generator` (infrastructure.ts 59.99) targets `extendedSystems.power`, posts fuel cost, does not touch the asset | Pass |
| Registration seam | `register_infrastructure_asset` never calls `installGenerator` (322-366); no kW/fuel/autoTransfer from this asset | F-G1 |
| Observation | `projectInfrastructureView.power` shows grid/fuel/load, but no asset condition row | Partial (F-04) |
| Scope checks | `structureProvidesService` barn/shed; `failedStorageSpoilageFactor` bin/silo; neither reads generator condition | Pass (N/A) |

**Evidence matrix:** bridge [source-verified Pass]; consumers [source-verified Pass]; 0.05 burn + ledger [source-verified Pass]; low-reserve [source-verified Pass]; registration gap [source-verified F-G1].

**Findings:** F-G1 (Medium). The bridge the prompt requires EXISTS and changes persisted power behavior — the remaining gap is that registering the asset alone creates no power record. **Regression:** + register + install switch + refuel -> `powerAvailable` true in a seeded outage, fuel burns at 0.05 L/kW-night; - failed asset -> `generatorUsable` false with `get_power_status`.
