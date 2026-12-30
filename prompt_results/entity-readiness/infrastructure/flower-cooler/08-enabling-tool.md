# 08 — The cooler as an enabling tool

**Verdict:** Partially functional (source-verified). The cooler gates harvest, hold and every sale outlet; the decay path and the over-capacity hint leak around it.

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Harvest gate | flower completion (`crop-completion.ts` 1464) and zoned completion (`crop-zone-commit.ts` 1425) call `flowerCoolingGate(state)`; on refusal the order is re-queued (`pausedReason: COOLING_REQUIRED`), the stand is left intact and a notice names `build_structure` or `repair_structure` | source-verified |
| Hold gate | `holdFlowers` requires `flowerCoolingGate.ok`; refusal names `build_structure` (none) or `repair_structure` (failed) | `storage.ts` (1905-1914) | source-verified |
| Sale gate | `sell_direct` per-lot `flowerLotCoolingGate`; `settle_florist_demand` requires at least one held lot then filters saleable lots by the per-lot gate; `settle_specialty_contract` `flowerCoolingGate` | `market-channels.ts:839`, `flower-enterprise.ts:531-546`, `markets-specialty.ts:1026` | source-verified |
| Observation disclosure | `observation.flowerCooler[]`: id, assetId, conditionPct, failed, capacityBunches, heldBunches, remainingBunches, holdingTempC, holdingRhPct, spoilageFactor, enablingTool; `get_storage_status.flowerLots` + `flowerEnablingTools` | `observe.ts` (5554-5575), `observability.ts` (344-380) | source-verified |
| Alerts | `flowerCoolingGate` failed → `flower_cooler:<id>:COOLING_REQUIRED`; full → `flower_capacity:<id>:COOLER_FULL` | `observe-alerts.ts#flowerCoolerAlerts` (3011-3046) | source-verified |
| Available tools | `availableToolsForState` contains `settle_florist_demand`, `sell_direct`, `build_structure`, `manage_storage` (phase- and state-filtered); `sell_product` is livestock-gated | `registry.ts#availableToolsForState` (1092), `LIVESTOCK_ONLY_TOOLS` (1079) | source-verified |
| Next enabling tool | `flowerCoolingGate` refusal names `build_structure` / `repair_structure`; `flowerLotCoolingGate` names `manage_storage action=hold_flowers` | `infrastructure-assets.ts` (493-560) | source-verified |
| Unsold/cull exit | `QUALITY_REFUSED` names `sell_direct`; cull is disposed at 25 c/bunch | `flower-enterprise.ts` (547-552) | source-verified |
| Downstream refusal | Warmed/failed/unheld lots are refused at the outlet regardless of other state; no outlet accepts an unheld bunch lot | `market-channels.ts` (839-855) | source-verified |

## Trace

- **Exposed:** aforementioned tools and the `flowerCooler` observation slice.
- **Reachable:** a correct agent builds the cooler, harvests (gate passes), then must hold before selling (the harvest and sale gates are both on the same `flowerCoolingGate`).
- **Executed:** the gate is evaluated per call against persisted state.
- **Effective:** a failed or missing cooler blocks harvest, hold and sale; grade decay is affected through the same gate (05).
- **Observable / Recoverable:** refusal codes are specific (`COOLING_REQUIRED`, `COOLER_FULL`) and non-destructive; the enabling tool is disclosed with each.
- **Settled / Durable:** state is unchanged on refusal.

## Gaps

- **FC-H2 (High):** the decay path does not consult the gate for unheld lots — it treats them as cooled, so the gate does not force bunches into the cooler.
- **FC-M2 (Medium):** `COOLER_FULL` discloses `sell_product`, not the florist outlet.
- Observation `failed` ignores `asset.failed` (FC-L2); no nights-held readout (FC-L3).
