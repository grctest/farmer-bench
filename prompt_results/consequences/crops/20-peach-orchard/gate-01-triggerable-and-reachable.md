# Gate 1 — Triggerable and reachable

**Verdict: Partially functional.** Every peach action is reachable through a registered
public tool, but the canonical opening cannot fund establishment, and two exposure
chains (frost-at-harvest, disease introduction) have no live caller at all.

## Public tool / action and schema

| Action | Tool | Schema / args | Source |
|---|---|---|---|
| Establish | `establish_perennial_block` | `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system`, optional `dry_run` | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` order 146.6 |
| Prune | `prune_perennial_block` | `fieldId|field_id`, optional `dry_run` | order 146.7 |
| Thin | `thin_perennial_fruit` | `fieldId|field_id`, required numeric `cropLoadPct`, optional `dry_run` | order 146.8 |
| Harvest | `harvest_perennial_block` | `fieldId|field_id`, optional `dry_run`; seed taken from `context.seed` | order 150.5 |
| Sell | `sell_perennial_fruit` | `lotId|lot_id` (no local `inputSchema`; fallback supplies `lotId`) | order 150.55 |
| Advisory record | `record_block_yield` | `fieldId`, numeric `yieldScore` 0–1, advisory only | order 150.6 |
| Remove | `remove_perennial_block` | `fieldId|field_id`, optional `dry_run` | order 150.7 |
| Read | `get_perennial_profiles`, `get_perennial_status` | no args; `readOnly: true` | orders 150.85, 150.8 |
| Disposal | no dedicated entry | reached as paid fallback inside `donate`, forced-sale and processing handlers | `registry/community.ts`, `registry/market-channels.ts`, `registry/value-added-processing.ts` |

Evidence: source-verified. Registration: `src/farmbench/tools/registry.ts:89,159`
spreads `perennialBlockToolEntries` into the live registry; no per-action availability
predicate exists beyond registration (all phases `M/A/E`, read tools `*`).

## Handler → engine mutation chains

- `establish_perennial_block` → `perennialCapacityGate(state,'establish')` →
  `establishBlock(state, fieldId, cropId, trainingSystem, state.clock)` →
  `chargePerennialHours(...,'establish')`. Engine writes `field.perennialBlock`
  (`cropId`, `trainingSystem`, `establishedYearIndex`, `establishedDay`,
  `cropLoadPct = 60`, `yieldHistory = []`), appends a NAV structure `PERENNIAL-<fieldId>`
  at condition 100 and resale = establishment cost, and posts `equipment` debit /
  `cash` credit. Rejects `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `FIELD_OCCUPIED`,
  `INSUFFICIENT_FUNDS`.
- `prune_perennial_block` → gate `'prune'` → `pruneBlock` → `applyBlockWork`: writes
  `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, optionally clears
  frost injury; posts `labor` debit / `cash` credit (880,000¢ for 40 ac).
- `thin_perennial_fruit` → gate `'thin'` → `thinFruit` → `applyBlockWork`: writes
  `lastThinYearIndex`, `lastThinDay`, `cropLoadPct`; posts 1,200,000¢ for 40 ac.
- `harvest_perennial_block` → gate `'harvest'` → `harvestBlock(..., context.seed)`:
  mints `FRUIT-<fieldId>-<year>` into inventory, records a real yield observation,
  backfills skipped markers, stamps `lastPerennialHarvestYearIndex` on the field.
- `sell_perennial_fruit` → `sellPerennialFruitLot`: ledger `cash` debit /
  `crop_sales` credit, `consumeInventoryQuantity` removes the lot.
- `remove_perennial_block` → gate `'remove'` → `removeBlock`: removes structure and
  block, writes `fieldHistory` disease row and `lastPerennialRemovalYearIndex`,
  posts salvage `cash` debit / `equipment` credit when salvage > 0.

## Reachable omission / delay / overload / exposure

| Trigger | Reachable? | Public path | Evidence |
|---|---|---|---|
| Miss prune | Yes — simply omit `prune_perennial_block`; window 350–60 wrap and once-per-season guard in `pruneBlock` | `perennial:prune:<fieldId>` alert; ×0.85 in `perennialBlockFactor` | source-verified |
| Miss thin / overload | Yes — `thin_perennial_fruit` with `cropLoadPct > 60` inside days 90–150; skipping keeps load at 60 | overload term in `perennialBlockFactor` | source-verified |
| Skipped harvest | Yes — omit `harvest_perennial_block`; `ALREADY_HARVESTED` guard only fires after a real harvest | backfill at later harvest; no immediate marker (P8) | source-verified |
| Frost at harvest | **No live block caller.** `frostHarvestGateForField` has zero callers in `src/`; annual harvest uses its own gate | gap P3 | source-verified |
| Winter cold exposure | Yes — Night `settleFieldWeatherAndSoil` → `winterInjuryStampedField` → `recordBlockWinterInjury` persists `frostInjuryPct` | `agronomy.ts:1370,2082-2088` | source-verified |
| Disease introduction | **No live writer.** `recordBlockDiseasePressure` has zero callers in `src/` | gap P4 | source-verified |
| Removal | Yes — `remove_perennial_block` → `removeBlock`, lien-guarded at resale basis | source-verified |
| Bypass `plant_field` with `peach` | Refused `UNKNOWN_CROP` (no catalog crop) and, on a block field, `PRECONDITION_FAILED/BLOCK_FIELD_OCCUPIED` | `registry-work-order-planting.ts:717-726`; `registry/field-work.ts:309-319` | source-verified |

## Observation / recovery / disposal / settlement

- Earliest actionable alerts from `perennialBlockAlerts`: `perennial:prune:<fieldId>`,
  `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`,
  `perennial:harvest:<fieldId>`; each carries `expectedWindow`, `nextOpenDay`,
  `nextOpenYearIndex`, `enablingTool` and severity. Fanned into observation at
  `observe-views.ts:5049`; read via `get_perennial_status`, `get_field_status`.
- Recovery: paid prune clears frost injury, thin resets load toward target, harvest
  mints one lot, sale settles once, removal releases capital; refused lot exits only
  through paid `disposePerennialFruitLot`.
- Buyer/disposal gate: `FRUIT_REFUSED_GRADES = ['sample']`, `FRUIT_INSTANT_SALE_ONLY_CODE`,
  `lienSaleGuard`, `FRUIT_FLOWER_LOT_CODE`.
- Ledger/NAV: structure enters `computeNav` via `collectRawSums`; each paid action posts
  exactly one balanced entry guarded by state stamps (no `onceKey` used).

## Blocking reachability defects

1. **P1 (High)** — 40-acre peach establishment = 60,000,000¢ > 10,000,000¢ opening cash;
   `establish_perennial_block` returns `INSUFFICIENT_FUNDS` on the canonical opening.
2. **P3 (High)** — no live frost-harvest gate on block harvest.
3. **P4 (High)** — no live disease writer, so the replant-succession spread path is dead.
4. **P5 (High)** — bearing-year harvest alert suppressed until `day > thinEndDay (150)`.

**Technical support:** partially functional (all verbs registered; two exposure chains
unreachable). **Economic:** not reachable in the canonical opening and not monetisable
inside 365 days; multi-year viability exists only with an external funded fixture.
