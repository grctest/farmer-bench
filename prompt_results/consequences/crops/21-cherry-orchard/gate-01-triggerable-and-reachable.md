# Gate 1 — Triggerable and reachable

**Verdict: Partially functional.** Every core block action is reachable through a registered
public tool, and winter injury is reachable through the live Night agronomy path. Disease
pressure, the block-aware frost *harvest* gate and skipped-year marking have no live writer /
caller, so their scenarios are not reachable end-to-end.

| Trace field | Current source |
|---|---|
| Public tool / schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles` in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (lines 138–707). Mutations require `fieldId`/`field_id`; thin requires `cropLoadPct`; establish requires a crop id and training system. Read tools are `phase:'*'`, `readOnly:true`. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` imports and spreads `perennialBlockToolEntries` (lines 89, 159). `perennialBlockToolEntries` occupy orders 146.6–150.85. No enterprise prerequisite gates them; phase `'M/A/E'` for mutations. `TOOL_BY_NAME` rejects duplicate registration (`lat.md/tools.md`, committed-artifact). |
| Handler | Tool handlers map aliases, call `perennialCapacityGate`, then the engine function; success wraps with `chargePerennialHours` (registry file lines 42–87, 201–236, 271–293, 333–355, 390–419, 474–501, 537–549). |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock` in `src/farmbench/engine/perennial-blocks.ts`. |
| Scheduler / Night caller | Winter injury: `src/farmbench/engine/agronomy.ts#winterInjuryStampedField` called at line 1370 inside the Night field loop, then the stamped block is carried into tick state at lines 2082–2088. Structure wear: `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (every 30th day, 0.5 condition points) includes `PERENNIAL-*` structures. |
| Persisted state | `FieldState.perennialBlock`, `FieldState.lastPerennialHarvestYearIndex`, `FieldState.lastPerennialRemovalYearIndex`, `structures[]` entry `PERENNIAL-<fieldId>`, `inventory[]` lot `FRUIT-<fieldId>-<year>`, `ledger[]`, `wellbeing.workedHoursToday`. |
| Observation / alert | `perennialBlockAlerts`, `perennialBlockView`, `get_perennial_status`, `perennialPaybackAlerts` (see gate 6). |
| Recovery / buyer / disposal | Paid prune/thin/harvest/sell/remove/dispose (gates 7–9). `lienSaleGuard` at sale and removal; `lienSaleStatusForLot` at forced-sale disposal. |
| Ledger / NAV settlement | Balanced double entry via `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150); block priced by `#perennialBlockValueCents` (line 279); NAV via `src/farmbench/engine/scoring.ts#computeNav` (line 1032) / `#forcedLiquidationNav` (line 1242) with `perennial` haircut 0.85. |
| Exact source symbols | `PERENNIAL_PROFILES`, `isPerennialCropId`, `isTrainingSystem`, `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `recordBlockWinterInjury`, `winterInjuryStampedField`, `perennialBlockToolEntries` (all above). |
| Evidence class | **source-verified** for live callers; **committed-artifact** for registry assembly description; no runtime probe. |

### Reachable scenarios

1. **Establish** — `establish_perennial_block {fieldId:'F-001', cropId:'cherry', trainingSystem:'open_center'}` → `establishBlock`. Reaches the five-year asset and its NAV structure. At shipped capital this returns `INSUFFICIENT_FUNDS` (finding F-01), which is itself a reachable, persisted-no-op outcome.
2. **Neglected prune** — omit `prune_perennial_block` through a dormancy season. `perennialBlockFactor` applies ×0.85 at harvest; `perennial:prune:<fieldId>` alert is emitted. **source-verified**.
3. **Delayed / late prune or thin** — call outside the window: `pruneBlock` / `thinFruit` return `PRECONDITION_FAILED` with `careWindowData` (`expectedWindow`, `windowOpen`, `nextOpenDay`). Once-per-season/year guards (`lastPruneSeasonStartYear`, `lastThinYearIndex`) reject duplicate care. **source-verified**.
4. **Overload** — `thin_perennial_fruit {cropLoadPct:100}` inside days 105–165 is accepted (`thinFruit` permits 0–100), persisting load 100 and an overload haircut at harvest. **source-verified**.
5. **Skipped harvest** — omit `harvest_perennial_block` in a bearing year. No lot and no immediate marker; `perennial:harvest:<fieldId>` alert appears after day 165. The skipped marker is only written by a later `harvestBlock` backfill (finding F-05). **source-verified**.
6. **Frost/winter exposure** — a Night cold below −2 °C reaches `blockWinterInjuryPctForCold` → `recordBlockWinterInjury` → factor drag and a `perennial:frost:<fieldId>` alert. `FROST_CROP_HARDINESS_C.cherry = -2` (`src/farmbench/engine/weather.ts#...`, line 81) and provisional flag (`water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`, line 1286). **source-verified**.
7. **Bypass attempts** — `plant_field`/annual path with `cherry` is blocked by the catalog-validated crop identity (`CROP_IDS` membership; `isCatalogCropId`) and by `establishBlock`'s `FIELD_OCCUPIED`/precondition guards; `record_block_yield` is advisory-only; relabelled lots are rejected by `#isFruitInstantSaleBasis`; pledged lots are refused at sale/removal/forced-sale. **source-verified** for guards, **not runtime-probed**.
8. **Not reachable** — disease pressure (`recordBlockDiseasePressure` has no caller), `frostHarvestGateForField` (no caller outside its definition), `recordBlockSkippedYear` at the year boundary (no caller), and any chill-hour-driven bearing delay (`chillHours` unconsumed). **source-verified**.

### Positive / negative regression pair

- **Positive:** at seed 1, `establish_perennial_block` on an affordable small field with `cropId:'cherry'` succeeds, appends `PERENNIAL-<fieldId>` at condition 100, and `get_perennial_status` reports `paybackBeyondHorizon: true`. A dormancy-window `prune_perennial_block` posts one labour/cash pair and stamps `lastPruneSeasonStartYear`.
- **Negative:** `plant_field` with `cropId:'cherry'` is rejected as non-catalog; `prune_perennial_block` on day 200 returns `PRECONDITION_FAILED` with `expectedWindow {355,65}`; a second prune in the same season returns `PRECONDITION_FAILED`; `harvest_perennial_block` on a juvenile block returns `NOT_BEARING` with no lot.
