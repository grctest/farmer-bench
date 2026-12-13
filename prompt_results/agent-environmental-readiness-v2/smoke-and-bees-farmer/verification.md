# Verification - smoke and bees

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `work-windows.ts#workWindowForDay` | Live | 105-130 draws smoke/lightning on `weather.ops` |
| `work-windows.ts#assessWorkWindow` | Live | 200-290; closes at `SMOKE_RESTRICT_INDEX` 55 (14), marginal from 35; consumed by field work gating |
| `work-windows.ts#SMOKE_RESTRICT_INDEX` | Live | 14 (55), assessed at 214-218 |
| `events.ts#createEventSystem` wildfire signal | Live | `wildfire_smoke` event raises work-window smoke to `WILDFIRE_SMOKE_INDEX` 80 (`events.ts` 739, 1005-1014); apiary fallback `bees.ts` 1136-1140 |
| `apiary-quality.ts#honeyGrade` | Reads smoke indirectly | 146-163 via `smokeTaintPct`; the index-to-taint conversion is `smokeHoneyTaintRisk` 77-90 |
| `apiary-quality.ts#forageIndex` | Reads smoke directly | 434 via `smokeForageFactor` 62-75 |
| `bin-entry.ts#recordBinEntry` | Grain-only lot damage | Stamps `smoke_damaged` on grain lots; honey has no bin path, but taint reaches honey grade through `smokeTaintPct` |
| `observe.ts#buildObservation` smoke surface | Partial | apiary block has forage index and taint but not the smoke index (`observe-views.ts` 3789-3834); work-window alerts exist (`work-windows.ts` 390-397) |
| `input-schema-fallbacks.*` | Present | `manage_bees` accepts `smokeIndex` for the forage report (`manageBeesForage` 1599-1608); settlement smoke is state-derived |

## Explicit dead-link check

The suspected dead link is **not** dead. The chain is:

`workWindowForDay`/wildfire event -> cached smoke index
(`work-windows.ts` 148-197) -> apiary tick `smokeIndex` (`bees.ts` 1136-1140)
-> `forageIndex` (`bees.ts` 1295-1303) -> honey gain (`updateColony`
428-457), and -> `smokeHoneyTaintRisk` -> `honeyGrade` (`bees-winter-storage.ts`
90-106; `apiary-quality.ts` 146-169).

The chain **does** break for the in-field pollination factor
(`canonicalPollinationFactor`, F40-02).
