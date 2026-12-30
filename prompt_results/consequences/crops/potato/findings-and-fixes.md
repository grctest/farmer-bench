# Potato findings and fixes

Severity follows the shared consequence contract: **Critical** = breaks
correctness/durability of money or state; **High** = a mandated consequence is
absent or inverted; **Medium** = partially wired consequence; **Low** = advisory
or tooling seam.

## Resolved since prior audit

No finding from the prior audit (`prompt_results/consequences/crops/potato`,
2026-12-28) has been resolved in the current source. Only
`src/farmbench/engine/scheduler/index.ts` changed after that audit and it does
not touch potato. Every prior finding is still open in the current tree:

| Prior finding | Status | Current symbol that still carries the gap |
|---|---|---|
| F1 unharvested carry-over marker | still open | `scheduler/carry-over.ts#UNHARVESTED_HISTORY_MARKERS` (no `potato`) |
| F2 post-harvest grading laundering | still open | `postharvest.ts#postharvestProduceGrade` (sets `grade: 'A'`) |
| F3 digger/stone bruise overlay unreachable | still open | `crop-quality.ts#harvestQualityOverlay` (`diggerTypeId`/`stoneStatePct` args) |
| F4 signed specialty contract ignores 0.8 fallback | still open | `market-sale-paths.ts#hasOpenContractForCrop` (reads `state.market.contracts` only) |
| F5 cure window descriptive only | still open | `crop-quality.ts#potatoCureOutcome` (`curingDays` not consumed) |
| F6 root shared-cellar mixing missing | still open | `storage-logistics.ts#binMixingSpoilageShare` (grain only) |
| F7 outlet matrix specialty-only | still open | `market-sale-paths.ts#potatoOutletGradeDecision` (only `settleSpecialtyContract` caller) |
| F8 harvest window not enforced / no alert | still open | `harvest.ts#harvestWindowBlock` (returns `null` for potato) |
| F9 no pre-frost forecast alert | still open | `observe-alerts.ts` (`crop:frost` post-injury only) |
| F10 contract-fallback alert points at forward tool | still open | `observe.ts` `contractFallback` (`sign_marketing_contract`) |

## Findings

### F1 — Unharvested potato leaves no year-boundary legacy (High)

- **Symbol:** `src/farmbench/engine/scheduler/carry-over.ts#UNHARVESTED_HISTORY_MARKERS`
  (contains only `pumpkin`, `dry_bean`); `crop-completion.ts#writeCarryOverFieldMarker`;
  `crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS` (only set in the harvest branch).
- **Caller chain:** `tick.ts#runTick` → `crop-completion.ts#advanceFieldCrop`
  (day 365 night) → `writeCarryOverFieldMarker(field, stand.cropId, yearIndex)`.
  For `potato` the marker set lookup misses, so `fieldHistory` gains no
  unharvested row; `applyHarvestCompletion` is never reached, so
  `field.plowRequiredNext` stays false.
- **Persisted before/after:** before = `field.cropStand` present, `fieldHistory`
  unchanged, `plowRequiredNext = false`; after day 365 = unchanged. The stand
  still blocks re-plant (`FIELD_OCCUPIED`) but no history/rotation pressure and
  no plow obligation appear.
- **Ledger/NAV:** no ledger entry; NAV carries the standing crop only.
- **Evidence:** source-verified.
- **Fix:** add `'potato'` to `UNHARVESTED_HISTORY_MARKERS` so
  `writeCarryOverFieldMarker` writes an unharvested history row, and set
  `plowRequiredNext` at the day-365 marker for an unharvested
  `PLOW_REQUIRED_AFTER_CROPS` stand (or in `writeCarryOverFieldMarker`).
- **Regressions:** positive — leave potato unharvested past day 365, then next
  `plant_field` sees history and a `PLOW_REQUIRED` gate; negative — harvest
  normally, confirm the same `plowRequiredNext` behaviour and no extra history
  row.

### F2 — Post-harvest grading can launder a sample potato to grade `A` (High)

- **Symbol:** `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`
  (reads `storageLossPct`/`bruisePct`/`chillingPct`, sets `grade: 'A'`, ignores
  `lot.grade`), `#processHarvestLot`; `market-sale-paths.ts#GRADE_DISCOUNTS`
  (`A: 0`).
- **Caller chain:** `tools/registry/crop-animal-expansion.ts` order 142
  `process_harvest_lot` → `postharvest.ts#processHarvestLot` →
  `postharvestProduceGrade`.
- **Persisted before/after:** before = `lot.grade = 'sample'`, `bruisePct ≥ 25`
  or `storageLossPct`; after = `lot.grade = 'A'`, `storageQuality` dropped for a
  non-flower lot; premium posted to `other_income`.
- **Ledger/NAV:** one labour charge and one premium `postLedgerEntry`; NAV rises
  even though the underlying defect is unchanged.
- **Evidence:** source-verified.
- **Fix:** `postharvestProduceGrade` must consume the lot's existing
  `storageQuality` defect and `lot.grade` (no upgrade above the persisted
  ceiling), and `GRADE_DISCOUNTS`/`settledLotPriceCents` must keep a
  `sample`/US No. 2 ceiling after processing. `potatoOutletGradeDecision`
  should be applied to the processed grade too.
- **Regressions:** positive — process a `sample` potato lot; result cannot
  exceed `sample` and still earns the 15 % haircut/refusal; negative — process a
  clean US No. 1 lot and confirm only the line's bounded uplift applies.

### F3 — Rough-digger / stone bruise overlay is unreachable (Medium)

- **Symbol:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`
  (`diggerTypeId`, `stoneStatePct` bruise branch, sample ≥ 25 / US No. 2 ≥ 10);
  `src/farmbench/engine/harvest.ts#harvestToInventory` args.
- **Caller chain:** `crop-completion-harvest.ts#applyHarvestCompletion` calls
  `harvestQualityOverlay` and `harvestToInventory` **without**
  `diggerTypeId`/`stoneStatePct`; the registry activation path refuses a
  non-covering harvest implement (`harvestImplementCoversCrop`,
  `IMPLEMENT_INCOMPATIBLE`). So the overlay bruise branch and the sample ceiling
  (≥ 25) never fire.
- **Persisted before/after:** before = `bruisePct 0`; after = only the live
  `2 + 6 rock (no trap) + 2 delayed > 7` = max 10 (`US No. 2`). The `sample`
  ceiling is unreachable.
- **Ledger/NAV:** only the US No. 2 2 % discount applies.
- **Evidence:** source-verified.
- **Fix:** pass the bound machine's digger capability and `fieldStonePct` into
  `harvestQualityOverlay`/`harvestToInventory` from
  `applyHarvestCompletion`, and allow a generic/scope-less digger to reach the
  priced bruise branch instead of a categorical refusal (or gate the refusal
  behind an explicit option).
- **Regressions:** positive — harvest stone-heavy ground with a rough generic
  digger and confirm a bruise ≥ 25 `sample` ceiling reaches
  `settledLotPriceCents`; negative — harvest with the scoped
  `potato_harvester_2row` and confirm no digger bruise surcharge.

### F4 — A signed `ware_potato` specialty contract does not clear the 0.8 fallback (Medium)

- **Symbol:** `src/farmbench/engine/market-sale-paths.ts#hasOpenContractForCrop`
  (reads only `state.market.contracts`); `timing-curves.ts#contractSettlementMode`
  (`CONTRACT_FALLBACK_FACTOR` 0.8).
- **Caller chain:** `settle_specialty_contract` (specialty contract lives in
  `state.market.signedSpecialtyContracts`) →
  `lotQualityPricingInputs(lot, contract !== undefined)`; but the harvest
  grading path `applyHarvestCompletion` uses `contractSettlementMode` from the
  forward `state.market.contracts`, so a specialty-only contract still prices at
  the 0.8 fallback.
- **Persisted before/after:** before = `contractFallback` factor 0.8 applied at
  harvest; after = unchanged even after `sign_specialty_contract`
  (`ware_potato`).
- **Ledger/NAV:** harvest lot `valueCents` left 20 % below a contracted
  reference.
- **Evidence:** source-verified.
- **Fix:** make `hasOpenContractForCrop` (or `contractSettlementMode`) also
  recognise an open `signedSpecialtyContracts` entry for the crop, and pass the
  resolved contract into `harvestQualityOverlay`/`lotQualityPricingInputs`.
- **Regressions:** positive — sign `ware_potato` then harvest, confirm
  `spot_fallback` no longer applies; negative — no contract, confirm the 0.8
  fallback is unchanged.

### F5 — Cure window is descriptive only; no cure action (Medium)

- **Symbol:** `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`
  (`curingDays`, `storability`, `storageLossPctPer30Days`); storage action list
  (`tools/registry/storage.ts#MANAGE_STORAGE_ACTIONS`).
- **Caller chain:** `harvestQualityOverlay` → `potatoCureOutcome`; `store_root_crop`
  records the resulting `storability`/`clampHoldDays` but `curingDays` is never
  consumed by Night decay or `settledLotPriceCents`. There is no `cure` action
  to skip.
- **Persisted before/after:** before/after = `storageQuality.curingDays`
  present but inert; no penalty for a warm/wet cellar beyond the generic
  `potatoCellarRotSharePct` path.
- **Ledger/NAV:** none.
- **Evidence:** source-verified.
- **Fix:** either add a distinct `cure` step that gates storage entry (a missed
  cure applies the `potatoCureOutcome` penalty) or make `curingDays` drive the
  first-10-day decay factor in `advanceStoredCropQuality`.
- **Regressions:** positive — a lot stored without the cure window shows a
  lower storability / faster decay than a cured control; negative — a properly
  cured lot keeps the base decay.

### F6 — Root lots take no shared-cellar mixing spoilage (Medium)

- **Symbol:** `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`
  (grain-only caller in `drying.ts`).
- **Caller chain:** `advanceStoredCropQuality` (agronomy Night) computes
  per-lot decay but never reads a sibling lot sharing the structure, so a
  bruised/wet potato lot cannot infect a neighbour.
- **Persisted before/after:** before = two lots in one cellar, one with
  `cellarRotPct`; after = only the affected lot decays.
- **Ledger/NAV:** no neighbour loss → understated loss, not minted cash.
- **Evidence:** source-verified.
- **Fix:** add a root-cellar mixing term to `advanceStoredCropQuality` that
  derives a spoilage share from the worst lot in the structure (bounded), keyed
  by `structureId`.
- **Regressions:** positive — two lots in one cellar, one warm/wet, confirm the
  neighbour's decay rises; negative — separate cellars, confirm isolation.

### F7 — Outlet refusal matrix runs only on specialty settlement (High)

- **Symbol:** `src/farmbench/engine/market-sale-paths.ts#potatoOutletGradeDecision`
  (only `settle_specialty_contract` caller); `#settledLotPriceCents` (generic).
- **Caller chain:** `sell_spot` and `sell_direct` (channels `food_hub`,
  `direct_csa`) apply only `GRADE_DISCOUNTS`, not the outlet matrix, so a
  `sample` potato is sold with a 15 % haircut instead of being refused by
  `processor` / discounted by `food_hub`/`direct_csa`.
- **Persisted before/after:** before = `lot.grade = 'sample'`; after generic
  sale = sold (only 15 % discount) instead of the outlet's mandated refusal.
- **Ledger/NAV:** sale cash credited; cash overstated relative to the contract
  truth.
- **Evidence:** source-verified.
- **Fix:** route every potato buyer path (`sell_spot`, `sell_direct`,
  `settle_specialty_contract`) through `potatoOutletGradeDecision` keyed by
  channel, and refuse or discount before posting.
- **Regressions:** positive — a `sample` potato at `processor` (or `food_hub`)
  is refused/discounted per the matrix; negative — a US No. 1 lot pays.

### F8 — Potato catalog harvest window is not enforced and has no alert (Medium)

- **Symbol:** `src/farmbench/engine/harvest.ts#harvestWindowBlock` (returns
  `null` for potato: `year_offset` 0 and not in the dry_bean/sugar_beet list).
- **Caller chain:** `harvest_field` checks `harvestWindowBlock`; it returns null
  so a lift after Oct 15 is allowed with the frost gate only.
- **Persisted before/after:** before/after = no window state.
- **Ledger/NAV:** none.
- **Evidence:** source-verified.
- **Fix:** give potato a harvest window in `harvestWindowBlock` based on
  `potato.json` Aug 15–Oct 15, and emit an alert when the current day nears the
  close.
- **Regressions:** positive — harvest on Oct 16 is blocked or penalised with an
  alert; negative — a late-September harvest passes.

### F9 — No pre-frost forecast alert for potato (Medium)

- **Symbol:** `observe-alerts.ts` (`crop:frost` fires only when
  `frostDamagePct >= 0.2`); `get_field_status` exposes
  `frostRisk`/`frostEscapeMarginDays`.
- **Caller chain:** observation only; the pushed alert is post-injury.
- **Persisted before/after:** none before injury.
- **Ledger/NAV:** none.
- **Evidence:** source-verified.
- **Fix:** emit a `crop:frost_forecast` alert from the forecast min temp and
  `frostEscapeMarginDays` with `enablingTool` `get_field_microclimate`, before
  the injury threshold.
- **Regressions:** positive — a forecast below the potato hardiness threshold
  raises a pre-injury alert; negative — a mild forecast does not fire.

### F10 — `contractFallback` alert points at the forward-contract tool (Low)

- **Symbol:** `src/farmbench/engine/observe.ts` `contractFallback`
  (`enablingTool: 'sign_marketing_contract'`).
- **Caller chain:** `buildObservation` emits the alert for a potato lot priced
  at 0.8.
- **Persisted before/after:** none.
- **Ledger/NAV:** none.
- **Evidence:** source-verified.
- **Fix:** when a `potato`/`ware_potato` specialty programme exists, point the
  alert's `enablingTool` at `sign_specialty_contract` (or list both), and make
  the tool resolve in `TOOL_REGISTRY` for the current state.
- **Regressions:** positive — a potato lot without a contract shows a resolvable
  enabling tool; negative — a contracted lot shows no fallback alert.

## Severity summary

| Id | Severity | Headline |
|---|---|---|
| F1 | High | Unharvested potato leaves no history marker / plow obligation |
| F2 | High | Post-harvest grading launders a sample potato to `A` |
| F7 | High | Outlet refusal matrix runs only on specialty settlement |
| F3 | Medium | Rough-digger bruise overlay unreachable |
| F4 | Medium | Signed specialty contract doesn't clear 0.8 fallback |
| F5 | Medium | Cure window descriptive only |
| F6 | Medium | No root shared-cellar mixing spoilage |
| F8 | Medium | Harvest window not enforced / no alert |
| F9 | Medium | No pre-frost forecast alert |
| F10 | Low | Contract-fallback alert names the forward tool |
