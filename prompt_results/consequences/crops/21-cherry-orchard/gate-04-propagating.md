# Gate 4 — Propagating

Verdict: **PASS with gaps (source-verified; runtime not re-probed)**. Block neglect propagates to the NAV structure, the shared owner-hour cap, the field's successor history, and the fruit lot/sale/lien chain. Disease propagation is only wired through replant succession and therefore has no live source (finding F3). Costs are per-acre and scale with field size.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | All perennial tools (Gate 1) plus `get_perennial_status`, `get_perennial_profiles`, `get_field_status` and the owner-hour-gated care tools. |
| Registration/availability | `perennialBlockToolEntries` in `TOOL_REGISTRY`; `perennialCapacityGate` at handler entry (owner-hours). |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`; `perennialBlockView`, `perennialBlockAlerts`. |
| Engine mutation | Structure row, field history, owner hours, lot inventory, ledger/finance. |
| Scheduler/Night caller | `structuresWearNight` (finance Night); `createAgronomySystem` (winter injury); alert fan-in in `buildObservationTail`. |
| Persisted state | Block + structure + field history + `lastPerennial*` + owner hours (`workedHoursToday`). |
| Observation/alert | Care/frost/disease/harvest/payback alerts; block view; payback warning. |
| Recovery action | Paired paid recovery (prune/thin/harvest/sell/remove); no direct block repair. |
| Buyer/disposal gate | Fruit outlet grade + lien gate; disposal through outlets; structure lien guard. |
| Ledger/NAV settlement | Balanced ledger entry per action; structure NAV + condition write-down; forced-liquidation 0.5. |
| Exact source symbols | `perennialBlockValueCents`, `perennialCapacityGate`, `chargePerennialHours`, `orchardReplantSuccessorPressure`, `rotationPathogenPressure`, `frostHarvestGateForField`, `structureNavBasisCents`, `structureWriteDownCents`. |
| Evidence class | source-verified. |

## Coupling paths and callers

| Path | Propagation | Source-verified detail |
|---|---|---|
| Block → NAV structure | `establishBlock` creates `PERENNIAL-<fieldId>` in `state.structures` with `resaleValueCents = perennialBlockValueCents(field,'cherry',trainingSystem)` and `condition:100`. `computeNav` prices the structure via `structureNavBasisCents`; a later condition write-down flows through `environmentalQualityBreakdown.structureConditionCents` exactly once. Forced liquidation applies `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5`. | `src/farmbench/engine/perennial-blocks.ts:397-505`; `src/farmbench/engine/scoring.ts:458,540-545,884-893,1000-1048,1163-1171,1358` |
| Block → shared owner-hours / other blocks | `perennialCapacityGate` checks `extendedSystems.wellbeing.workedHoursToday + PERENNIAL_OWNER_HOURS[action] > 12` and rejects `OWNER_HOURS_EXCEEDED` (`enablingTool: end_day`); after success `chargePerennialHours` increments the counter. The counter is shared with all other owner work and resets nightly (`workedHoursToday: 0`). Establish=4h, prune=2h, thin=2h, harvest=3h, remove=2h. | `src/farmbench/tools/registry/perennial-blocks.ts:33-110`; `src/farmbench/engine/labor-system.ts:427-455`; `src/farmbench/catalog/data/labour/labour.json:25` |
| Block → field history → replant | `removeBlock` appends `{cropId:'cherry', yearIndex, yieldPerAcre:0, diseasePressurePct:block.diseasePressurePct ?? 0}` to `fieldHistory` (capped at 4). `establishBlock` for the next `orchard_replant` host (`cherry`, `apple`, `grape`, `peach`, `strawberry`) calls `orchardReplantSuccessorPressure`: base `rotationPathogenPressure` × worst recorded `diseasePressurePct`/100, rounded to 3 decimals, and writes the successor block's `diseasePressurePct = round(pressure × 100)` and `lastDiseaseYearIndex`. A clean predecessor returns exactly 0. | `src/farmbench/engine/perennial-blocks.ts:818-846,1387-1419`; `src/farmbench/engine/crop-quality.ts:1743-1774,1820-1850` |
| Block → fruit lot → sale/cash | `harvestBlock` writes `FRUIT-<fieldId>-<yearIndex>` with `quantity`, `grade`, `fruitSaleBasis`, `valueCents`; `sellPerennialFruitLot` posts `cash/crop_sales` and consumes the lot; `disposePerennialFruitLot` posts `losses/cash` 2,500¢ and consumes it. The lot is the only vehicle for block revenue. | `perennial-blocks.ts:961-1322`; `storage-logistics.ts:1036-1090` |
| Block → lien holders | `sellPerennialFruitLot` calls `lienSaleGuard(applications, lot.id)`; `removeBlock` calls `lienSaleGuard(applications, structureId)` and returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'`; the guard keys on the lot/structure id. | `perennial-blocks.ts:1162-1167,1365-1378`; `lender.ts:912-938` |
| Block → frost/harvest | `harvest_perennial_block` runs `frostHarvestGateForField(blockField, dailyWeather(seed, day).tMinC)`; the gate reads the block crop id when no annual stand exists. `frostHardinessForRunDay('cherry', day)` gives −2 °C in spring (months 3–5) and −15 °C dormant-wood otherwise. | `registry/perennial-blocks.ts:395-412`; `water-operations.ts:863-895`; `weather.ts:56-149` |
| Block → disease alert / health | `perennialBlockFactor` multiplies `perennialBlockHealthFactor(blockStandHealth01)`; `perennialBlockAlerts` emits `perennial:disease:<fieldId>` when `diseasePressurePct > 0`; `removeBlock` carries the disease into field history. **However, no live caller writes `diseasePressurePct` in-season** (`recordBlockDiseasePressure` has no production caller). | `perennial-blocks.ts:789-846,1961-1985`; gap F3 |

## Cross-entity propagation test design (source-derived)

1. Two cherry blocks on separate fields in the same owner day: 4 other owner-hours already used; `establish` (4h) → 8h, `prune` (2h) → 10h, `thin` (2h) → 12h; the subsequent `harvest` (3h) exceeds 12h and is refused `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` (no state change). This is the shared cap closing per-block unlimited synchronous call spamming.
2. Establish block A with a persisted disease stamp `diseasePressurePct = 60`, remove A, then establish B on the same field next year: `orchardReplantSuccessorPressure` = `0.62 × 0.60 = 0.372`; B starts at `diseasePressurePct = 37`, stand health 0.63, health factor 0.9445 → 0.945, and the disease alert names `remove_perennial_block`. (Requires the missing writer in F3 to create A's stamp; with today's code the only reachable route is a direct state fixture.)
3. `removeBlock` at 5 years: structure resale 1,400,000¢ (70% of 2,000,000) → cash +1,400,000, equipment −1,400,000; NAV stays equal to the 1,400,000 carried structure value after the paired condition write-down is released.

## Propagation limits (honest gaps)

- No `cherry` row exists in `ROTATION_INTERVAL_YEARS` (`src/farmbench/engine/crop-quality.ts`), so `rotationPathogenPressure` defaults the interval to 1 (`Math.max(1, ROTATION_INTERVAL_YEARS[cropId] ?? 1)`), making the host-group pressure on a replant relatively aggressive (base 0.62 for a single preceding cherry row). This is an intentional-looking gap; the prompt's expected host-group mapping (`orchard_replant`) is present.
- No shared labour work-order cost: perennial care is synchronous and does not create a scheduler work order or consume machine/crew capacity; it only charges `labor` cash and owner hours.
- Owner-hours gate is a no-op when `extendedSystems.wellbeing` is absent (legacy/test states), disclosed as `ownerHourGate: 'advisory'`.

## Gate verdict

**Pass with gaps.** Propagation to NAV, owner-hours, field history/succession, lots and liens is real and wired; disease propagation lacks a live source (F3). No unguarded cash mint is reachable through propagation.
