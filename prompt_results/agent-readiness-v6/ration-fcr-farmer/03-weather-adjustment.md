# 49.3 Weather adjustment — partially functional

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=water` (`waterAction fill/test/treat/thaw/repair`, `quantityL`, `heated`, `nitratePpm`, `salinityPpt`) `M/A/E` | `livestock.ts:86`; wrapper `manage_water` order 81.2 (`:142-156`, forces `action=water`) | `waterLivestock` | fill reserve; test/treat post fees; repair path | `herdDiscipline` freeze notice; tick sufficiency | `waterReserveL`, `herd.waterQuality{qualityScore,frozenFraction,heated,...}` | `labResult SAFE/UNSAFE`, `WATER_EMPTY` + `manage_water_ops` | test/treat `postLedgerEntry` (`:2079,2168`) | `registry-livestock.ts:2000-2200+` | Executed ✓ |
| `manage_water_ops` | `water-operations.ts:87` | ops handler | water-ops structures | `effectiveWaterHeated` reads | heated troughs/ops seam | enabling tool on outages | ops costs | `water-operations.ts:45-89` | Separate wrapper, not shadow: distinct name/action |
| `get_winter_ration` `*` | field-work `:1722` | read | none | n/a | — | thermal ration | none | `field-work.ts:1729` | Advisory |

Verified live effects: heat ≥32°C intake factor in `herdDiscipline` (`livestock-husbandry.ts:226-250`, sheep shear relief, shelter relief) and unmanaged-layer fallback `heatIntakeFactor` in tick (`livestock-tick.ts:824-827`, symbol `livestock-ration.ts:925`); `thermalBandsForDay` (`ration.ts:1110`) called in tick `:235`; frozen share via `waterFreezeFraction` (`livestock-reserves.ts:102`) in discipline `:510`, tick helpers `:214`, tick `:321`.

Defects:
- **Caller-forged water test (RF49-01, Medium):** `waterLivestock test` takes `nitratePpm` (default 12), `salinityPpt` (0.4), `heated` from the caller (`:2092-2117`) and persists them as `waterQuality`. A caller can persist a SAFE/high qualityScore and heated=true under any real weather; only `tMinC` is state-derived (`:2097`). `reserves` similarly accepts caller `tMinC/heatedWater`.
- **Trough sizing is health-only (RF49-03, Medium):** `sizeWater` (`ration.ts:490`) is consumed in discipline (`:489-502`) but undersizing adds a flat-rounded health penalty `0.25+0.5*(1-share)` — no gain/yield intake discount (contrast bunk, stage 04). Prompt RF-07 note ("sizingShare plus flat trough penalty") matches current source.
- Failed `water_system`: fill/test/etc reject `PREREQUISITE` with `enablingTool: repair_infrastructure_asset` and hint that `waterAction=repair` also restores (`:2053-2066`) — recovery path exists and is observable ✓. Feed also blocks on `stockWaterOutage` → `manage_water_ops` (`:497-507`).

Gate: Exposed ✓, Reachable ✓, Executed ✓, Effective ~ (forged quality; trough leg health-only), Observable ✓ for outage/repair, Settled ✓ for test/treat fees, Repeatable ✓ via repair.
