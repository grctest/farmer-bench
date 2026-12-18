# Findings and fixes — cherry orchard block (`cherry`)

Severity per the shared consequence contract (`prompts/consequences/README.md:122`):
**Critical** = state corruption, harness crash, money mint, core-loop blocker; **High** = major
missing consequence, exploitable bypass, material compliance or valuation failure; **Medium** =
partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/
helper drift.

All findings are **source-verified** against current `src/` unless marked otherwise. Runtime was
**not re-probed**; no fixed-seed dispatcher probe was authorized. Prior reports were used only as
historical leads.

## Resolved since prior audit

The prior `prompt_results/consequences/crops/cherry-orchard/` report is historical only. Its
finding IDs and line numbers were remapped to current symbols; dispositions are:

| Old finding | Disposition | Current evidence / implementing symbol |
|---|---|---|
| F1 / C1 — no monetisation in 365/730 d; unaffordable opening | **Still open** (documented product decision, honestly disclosed) | `PERENNIAL_PROFILES.cherry.bearingAgeYears=5` (`perennial-blocks.ts:169`); `NOT_BEARING` (`:980-987`); `noMonetizationPath` (`tools/registry/perennial-blocks.ts:589`); `paybackBeyondHorizon` (`:669-690`); `CHANGELOG.md:185`. No implementing symbol resolved it. See F-01. |
| F2 / C2 — disease has no live nonzero writer | **Still open** | `recordBlockDiseasePressure` (`perennial-blocks.ts:790-812`) has no caller; `orchardReplantSuccessorPressure` read only at `establishBlock:442-445`. See F-02. |
| F3 / C7 — `chillHours` published but unconsumed | **Still open** | `PERENNIAL_PROFILES.cherry.chillHours=1000` (`:164`); no engine reader. See F-07. |
| F4 / C8 — fruit lots have no cold chain | **Still open** (documented instant-sale basis) | `FRUIT_INSTANT_SALE_BASIS` (`:308-312`); book-value sale (`:1194`); `hold_produce` refuses cherry (`tools/registry/storage.ts:3143-3150`); `lat.md/crops.md:152`. See F-08. |
| C3 — block-aware frost harvest gate helper-only | **Still open** | `frostHarvestGateForField` (`water-operations.ts:810-842`) has no caller; `harvestBlock` has no frost check. See F-03. |
| C4 — milder frost lowers persisted injury | **Still open** | `recordBlockWinterInjury` writes `frostInjuryPct: clamped` (`:713`); same-year guard only at `:744`. See F-04. |
| C5 — skipped year persists nothing until later harvest | **Still open** | `recordBlockSkippedYear` (`:854-896`) uncalled; `backfillSkippedYears` only in `harvestBlock:1045-1049`. See F-05. |
| C6 — skipping thinning is inert | **Still open** | `establishBlock` seeds load 68 (`:454`); `thinFruit` only writer (`:605`); overload term (`:1484-1487`). See F-06. |
| C9 — no stand-loss state | **Still open** | factor clamp at `:1514`; only `removeBlock` ends a block; `PerennialBlockState` has no stand status. See F-09. |
| C10 — advisory entries can evict real history | **Still open** | `recordBlockYield` appends + `.slice(-4)` (`:677-685`); `boundedYieldHistory` only used by backfill (`:906-959`). See F-10. |
| C11 — horizon hardcoded to one crop year | **Still open** | `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR/365)` (`:110`). See F-11. |
| C12 — `nextWindowOpen` stale while window open | **Still open** | `nextWindowOpen` (`:1634-1645`) always returns window start; `careWindowData` tool handler does better. See F-12. |
| C13 — donation/disposal consume pledged lots without lien guard | **Partially resolved** | **Resolved for forced sale** by `src/farmbench/tools/registry/market-channels.ts#pledgedLotRefusal` + `lienSaleStatusForLot` callers (lines 110–124, 715–722, 766–773) and `src/farmbench/engine/lender.ts#lienSaleStatusForLot` (lines 893–914). **Still open** for donation (`community.ts:1442`) and processing (`value-added-processing.ts:121`). See F-13. |
| C14 — block invariant under-validates history/injury | **Still open** | `invariants-extra.ts:530-546`. See F-14. |
| C15 — status/payback realizable ignores training yield factor | **Still open** | `tools/registry/perennial-blocks.ts:642-649`; `observe-alerts.ts:1129-1131`. See F-15. |

No prior finding was fully resolved; one (C13) was half-resolved. F-16 below is new.

---

## F-01 (High) — Cherry cannot be established at shipped opening capital or monetise in either audited horizon

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.cherry.establishmentCostCentsPerAcre` (line 172), `#perennialBlockValueCents` (279–292), `#establishBlock` cash gate (435–438), bearing gate `#harvestBlock` (980–987); `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`/`#OPERATING_LINE_CENTS` (82–83).
- **Caller chain:** `establish_perennial_block` handler (`tools/registry/perennial-blocks.ts:201-236`) → `establishBlock` → `perennialBlockValueCents` → `INSUFFICIENT_FUNDS`. Harvest tool → `harvestBlock` → `NOT_BEARING` until age 5.
- **Persisted before/after:** field F-001 ~40 ac, cash 10,000,000¢, no block/structure → unchanged on refusal. Success would write block + structure and post equipment/cash.
- **Ledger/NAV:** refusal posts nothing. 40 ac × 2,000,000¢ = 80,000,000¢ (73,600,000¢ spur_pruned) vs 15,000,000¢ liquidity; 35-ac minimum parcel = 70,000,000¢. First bearing = `establishedYearIndex + 4` (day ≥1,461).
- **Evidence:** source-verified arithmetic; opening totals historical/committed-artifact.
- **Exact fix:** add a bounded `blockAcres` argument (1..field.acres) to `establish_perennial_block` and `establishBlock`, used for cost, structure capacity/resale and harvest quantity; or add a dedicated establishment credit whose borrowing base includes the block.
- **Positive regression:** `establish_perennial_block {fieldId:'F-001', cropId:'cherry', trainingSystem:'open_center', blockAcres:5}` succeeds, cash falls 10,000,000¢, `PERENNIAL-F-001` exists, `get_perennial_status` reports `paybackBeyondHorizon:true`.
- **Negative regression:** `blockAcres:41` on a 40-ac field is rejected `VALIDATION_ERROR`; without the argument the current `INSUFFICIENT_FUNDS` refusal is unchanged; `harvest_perennial_block` before age 5 returns `NOT_BEARING` with no lot at both 365 and 730 days.

## F-02 (High) — Disease pressure has no live nonzero writer; the disease consequence is inert

- **Where:** `perennial-blocks.ts#recordBlockDiseasePressure` (790–812, no caller), `#orchardReplantSuccessorPressure` (819–846, read only at 442–445), `#perennialBlockFactor` health term (1494–1496), `src/farmbench/engine/crop-quality.ts#perennialBlockHealthFactor` (2591–2597), `#ROTATION_PATHOGEN_HOST_GROUPS.cherry = 'orchard_replant'` (1674).
- **Caller chain:** removal writes `fieldHistory.diseasePressurePct` (1402–1410) → next `establishBlock` → successor factor. No call site ever writes a nonzero disease onto a block or cherry history row.
- **Persisted before/after:** `diseasePressurePct` absent/0 forever → `blockStandHealth01=1` → health factor 1 → `perennial:disease:<fieldId>` never emitted; successor pressure 0.
- **Ledger/NAV:** none while the path is inert; a successor establishment posts only the existing equipment/cash cost.
- **Evidence:** source-verified.
- **Exact fix:** add a live bounded writer — e.g. in the agronomy Night pass call `recordBlockDiseasePressure` with a 0–100 increment derived from persisted field/pest state, taking `max(existing, increment)` so it never decreases for free; otherwise delete the dead surface (`recordBlockDiseasePressure`, disease alert branch and `orchard_replant` host rows) and document removal.
- **Positive regression:** a block with a persisted source reaches 50% → disease alert `high`, factor ≤0.9, replant successor stamped nonzero disease with no extra ledger move.
- **Negative regression:** a clean block keeps `diseasePressurePct` absent, factor exactly 1, no alert, no posting.

## F-03 (Medium) — Block-aware frost harvest gate is helper-only; block harvest bypasses it

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (810–842, no caller outside its definition); `harvestBlock` (`perennial-blocks.ts:962-1003`) has no frost check; `harvest_perennial_block` handler (`tools/registry/perennial-blocks.ts:390-419`) calls `harvestBlock` directly. Annual work-order harvest calls `frostHarvestGate` (`tools/registry-work-order-harvest.ts:533,874`).
- **Persisted before/after:** lot minted with no frost/override stamp; the gate's `gated/requiresOverride/qualityRisk/warnings` are never consumed.
- **Ledger/NAV:** a frost-day harvest mints the full book-value lot instead of a risk-adjusted one.
- **Evidence:** source-verified.
- **Exact fix:** add `frostOverride` to the harvest tool schema; in the handler call `frostHarvestGateForField(field, forecastMin, frostOverride)` and return `FROST_RISK` when `requiresOverride`; on override apply `qualityRisk` to lot value (or stamp it on the lot) before inventory write.
- **Positive regression:** forecast −4 °C → `FROST_RISK` with `requiresOverride:true`; with override the lot value falls by the published `qualityRisk`.
- **Negative regression:** forecast 5 °C → gate not triggered, lot unchanged.

## F-04 (Medium) — A later milder frost lowers persisted injury without paid recovery

- **Where:** `perennial-blocks.ts#recordBlockWinterInjury` (696–718, writes `frostInjuryPct: clamped` unconditionally); `#blockWinterInjuryPctForCold` same-year guard (744); `#pruneBlock` clears injury (556–559).
- **Caller chain:** Night agronomy (`agronomy.ts:1370`) → `winterInjuryStampedField` → `blockWinterInjuryPctForCold` → `recordBlockWinterInjury` → `perennialBlockFactor` (1490–1493).
- **Persisted before/after:** year 0 −5 °C → 75%; year 1 −2.5 °C → overwritten to 13% with no prune; factor drag falls from 50% to 13% for free.
- **Ledger/NAV:** neither stamp posts; the later harvest's value rises with no cash move.
- **Evidence:** source-verified.
- **Exact fix:** write `frostInjuryPct: Math.max(block.frostInjuryPct ?? 0, clamped)`; set `lastFrostInjuryYearIndex` only when injury increases; clear only in `pruneBlock` and stop using the injury-year index as a prune-recover guard (use `lastPruneSeasonStartYear`).
- **Positive regression:** 75% in year 0 then a milder year-1 frost → still 75%, no ledger entry.
- **Negative regression:** a paid prune clears to 0 with exactly one labour/cash entry; a later same-year frost may stamp a new injury but never a lower one.

## F-05 (Medium) — Skipped bearing year persists nothing until a later harvest

- **Where:** `perennial-blocks.ts#recordBlockSkippedYear` (854–896, exported with no caller); `#backfillSkippedYears` (932–959, called only from `harvestBlock:1045-1049`).
- **Persisted before/after:** a bearing block ending unharvested keeps `yieldHistory` unchanged (no marker, no penalty); the gap is only marked at the next real harvest.
- **Ledger/NAV:** none; the marker is inspectable history, not a charge.
- **Evidence:** source-verified.
- **Exact fix:** call `recordBlockSkippedYear` from a Night/year-boundary pass when a bearing block reaches day 365 with no real record, and surface `skipped` entries in `perennialBlockView`/`get_perennial_status`.
- **Positive regression:** day 365 with no harvest → skipped marker in `yieldHistory`, visible in status, excluded from the biennial mean, no ledger entry.
- **Negative regression:** a harvested year writes a real record and no marker; a second marker call for the same year is a no-op (877–883).

## F-06 (Medium) — Skipping thinning has no consequence because load starts at target

- **Where:** `perennial-blocks.ts#establishBlock` seeds `cropLoadPct: profile.targetCropLoadPct` (454); `#thinFruit` is the only writer (595–608); overload term (1484–1487).
- **Persisted before/after:** load stays 68 → overload multiplier `1 − min(0.25,(68−68)×0.005) = 1`. Only a caller choosing >68 creates damage.
- **Ledger/NAV:** none from omission; a deliberate overload thin costs 28,000¢×acres and lowers grade.
- **Evidence:** source-verified.
- **Exact fix:** give the block a natural bearing-year load (e.g. a Night pass sets `cropLoadPct = max(current, target + min(25, 5×ageYears))` at bloom) so the overload term is reachable by omission and thinning to 68 becomes a real paid recovery.
- **Positive regression:** skip thin in a bearing year → load >68 → factor penalty/lower grade; one thin posting only when performed.
- **Negative regression:** a juvenile or already-thinned block keeps the neutral multiplier and no care charge.

## F-07 (Medium) — `chillHours` is published but never consumed

- **Where:** `PERENNIAL_PROFILES.cherry.chillHours = 1000` (`perennial-blocks.ts:164`); no engine reader (only profile literals and web-client plan fixtures).
- **Persisted before/after:** no chill accumulation on the block; no before/after; a low-chill winter cannot delay bearing or lower the factor.
- **Ledger/NAV:** none.
- **Evidence:** source-verified.
- **Exact fix:** consume chill in `perennialBlockFactor` or the bearing gate from a persisted chill accumulation (reuse `chillingHoursSincePlanting`/`vernalizationHoursDelta`), or remove the field from the profile and document chill as unmodelled.
- **Positive regression:** a low-chill winter delays bearing or lowers the factor with a persisted stamp.
- **Negative regression:** a full-chill winter stays exactly neutral.

## F-08 (Medium) — Fruit lots have no cold chain or holding-loss consequence

- **Where:** `perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS` (308–312), `#sellPerennialFruitLot` book-value settlement (1194), `crop-quality.ts#advanceStoredCropQuality` (1264+, reads `storageQuality` only), `tools/registry/storage.ts#hold_produce` (3143–3150).
- **Persisted before/after:** lot value unchanged after any holding time; no `storageQuality` stamped on fruit lots.
- **Ledger/NAV:** no holding loss and no cooler cost; instant sale is documented in `lat.md/crops.md:152` (**committed-artifact**), but the prompt requires a poor-storage consequence.
- **Evidence:** source-verified gap; committed-artifact design note.
- **Exact fix:** add a cherry produce-holding profile and a Night decay pass (or explicit cooler gate), or document the instant-sale limitation in the catalog and status disclosure so the absence is a stated product decision rather than a silent gap.
- **Positive regression:** hold a cherry lot warm 30 days → value lower (or refused) with a notice.
- **Negative regression:** sell immediately → full book value unchanged.

## F-09 (Medium) — No stand-loss or block-death state

- **Where:** factor clamp (`perennial-blocks.ts:1514`); only `removeBlock` (1325–1463) ends a block; `src/farmbench/engine/state/field-state.ts#PerennialBlockState` (291–303) has no stand status.
- **Persisted before/after:** even 100% frost injury + 100% disease leaves the block bearing at the 0.6 floor and the structure in NAV.
- **Ledger/NAV:** no terminal loss; NAV floored rather than failed.
- **Evidence:** source-verified.
- **Exact fix:** add persisted `standStatus?: 'healthy'|'failed'` written when the factor reaches the clamp with injury ≥50 and disease ≥50 for N years; `harvestBlock` returns `STAND_FAILED` and `removeBlock`/replant is the exit.
- **Positive regression:** repeated severe frost + disease → `failed`, harvest refused, notice names removal.
- **Negative regression:** a healthy or merely juvenile block never gets the status.

## F-10 (Medium) — Advisory yield entries can evict real harvest history

- **Where:** `perennial-blocks.ts#recordBlockYield` appends then `.slice(-MAX_BLOCK_YIELD_HISTORY)` (677–685); `#boundedYieldHistory` (906–925) is used only by `#backfillSkippedYears`.
- **Caller chain:** `record_block_yield` (advisory) and `harvestBlock` (real) share the same writer.
- **Persisted before/after:** four advisory entries can push out the oldest real entry, changing the biennial mean; the spec says advisory "never enter the biennial mean" (they are filtered) but they can still evict the real history they must not overwrite.
- **Ledger/NAV:** indirect through the next bearing year's ×0.9 decision.
- **Evidence:** source-verified.
- **Exact fix:** route every write through one bounded insert that drops advisory, then skipped, then the oldest real entry (reuse `boundedYieldHistory`).
- **Positive regression:** 4 advisory + 1 real entry retains the real entry and ≤4 ordered entries.
- **Negative regression:** history stays year-ordered; duplicate advisory same-year is a no-op.

## F-11 (Low) — Perennial horizon is hardcoded to one crop year

- **Where:** `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR/365)` (`perennial-blocks.ts:110`); consumers `perennialBlockView:1556`, `observe-alerts.ts#perennialPaybackAlerts:1123`.
- **Persisted before/after:** no state; a 730-day attempt reports `horizonYears:1`.
- **Ledger/NAV:** none (advisory).
- **Evidence:** source-verified.
- **Exact fix:** derive horizon from run config (or an explicit horizon argument) instead of the 365-day calendar.
- **Positive regression:** 730-day run reports 2 years and recomputes `bearsWithinHorizon`.
- **Negative regression:** 365-day run still reports 1.

## F-12 (Low) — `nextWindowOpen` reports a stale opening while a window is open

- **Where:** `perennial-blocks.ts#nextWindowOpen` (1634–1645); used by prune/thin/frost alerts (1690, 1706, 1722). The tool handler's `careWindowData` (`tools/registry/perennial-blocks.ts:110-134`) correctly returns `null` when open.
- **Persisted before/after:** none; day 360 inside the wrap window reports `nextOpenDay:355` with `nextOpenYearIndex:yearIndex`.
- **Ledger/NAV:** none (misleading advisory).
- **Evidence:** source-verified.
- **Exact fix:** when `inWindow(day,start,end)` is true, return `null`/current day instead of the window start; share one helper with `careWindowData`.
- **Positive regression:** day 360 alert says the window is open now.
- **Negative regression:** day 200 still says day 355.

## F-13 (Medium) — Donation and processing disposal consume pledged fruit lots without the lien guard (forced-sale half resolved)

- **Where:** `community.ts#disposeRefusedLotForDonation` called at line 1442, `value-added-processing.ts#disposeRefusedLotForProcessing` called at line 121, `perennial-blocks.ts#disposePerennialFruitLot` (1257–1318, no lien check). Contrast: `sellPerennialFruitLot` (1182–1185), `removeBlock` (1353–1368), and `market-channels.ts` forced-sale (715–722, 766–773) **do** guard via `lienSaleStatusForLot`.
- **Persisted before/after:** a pledged refused lot disappears from inventory at donation/processing while the pledge marker remains in `programsState.applications`.
- **Ledger/NAV:** each disposal posts `losses`/`cash` 2,500¢ and mints no cash, but lender collateral vanishes without a release.
- **Evidence:** source-verified. Partially resolved since prior audit — see table above for the implementing symbols (`lender.ts#lienSaleStatusForLot`, `market-channels.ts#pledgedLotRefusal`).
- **Exact fix:** call `lienSaleStatusForLot(state, lot.id)` before consuming the lot at both outlets and return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien`/`release_lien`.
- **Positive regression:** pledge `FRUIT-F-001-4` then donate/process → refusal with no cash or inventory change and enabling tool named; forced sale already refuses.
- **Negative regression:** an unpledged lot disposes once for 2,500¢ at each outlet.

## F-14 (Low) — Block invariant under-validates persisted history and injury

- **Where:** `src/farmbench/engine/state/invariants-extra.ts:530-546` checks crop id, training system, day 1–365, load 0–100, history ≤4 and scores 0–1.
- **Persisted before/after:** duplicate/descending years, `advisory:'yes'`, a fractional `cropLoadPct`, `frostInjuryPct:140` or a negative `lastFrostInjuryYearIndex` pass validation and can reach factor arithmetic.
- **Ledger/NAV:** corrupt state could distort a settlement.
- **Evidence:** source-verified.
- **Exact fix:** also validate unique ascending years, boolean `advisory`/`skipped`, integer `cropLoadPct`, `frostInjuryPct` 0–100 and non-negative injury/prune year stamps.
- **Positive regression:** duplicate years or injury 140 rejected at invariant check.
- **Negative regression:** a legal block (history ≤4, load 0–100, integer stamps) still passes.

## F-15 (Low) — Status/payback realizable value ignores the training-system yield factor

- **Where:** `get_perennial_status` realizable = `acres × yield × price` (`tools/registry/perennial-blocks.ts:642-649`) while establishment applies `costFactor` (650–657); `observe-alerts.ts#perennialPaybackAlerts:1129-1131` does the same.
- **Persisted before/after:** none; a pergola cherry block is compared at 1.0× yield vs 1.18× cost.
- **Ledger/NAV:** none (advisory), but the payback warning is wrongly pessimistic.
- **Evidence:** source-verified.
- **Exact fix:** multiply the realizable figure by `TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor` in both sites.
- **Positive regression:** pergola realizable rises 15% (factor 1.15).
- **Negative regression:** open_center (factor 1) is unchanged.

## F-16 (Low) — `get_perennial_status` omits the explicit `noMonetizationPath` flag required for this profile

- **Where:** `get_perennial_profiles` publishes `noMonetizationPath: bearingAgeYears > 1` and `inHorizonSaleOutlet:null` (`tools/registry/perennial-blocks.ts:589-591`), but `get_perennial_status` (619–704) publishes only `yearsToBearing`, `paybackBeyondHorizon`, `warning` and `horizonWarning`. Prompt section 6 requires status to report both.
- **Persisted before/after:** none; an agent reading only status sees the payback warning but no explicit statement that no in-horizon sale path exists.
- **Ledger/NAV:** none (advisory), but it can lead to wasting a commitment before discovering `NOT_BEARING`.
- **Evidence:** source-verified; prompt spec (section 6) as the authority for the required field.
- **Exact fix:** add `noMonetizationPath: profile.bearingAgeYears > PERENNIAL_RUN_HORIZON_YEARS` (and optionally `inHorizonSaleOutlet:null`) to each block row of `get_perennial_status`, derived from the same profile as `perennialBlockView`.
- **Positive regression:** status for a cherry block reports `noMonetizationPath:true` and `paybackBeyondHorizon:true`; no fake `nextTool:'harvest'` for a juvenile block.
- **Negative regression:** a strawberry block (bearing age 1) reports `noMonetizationPath:false` and the in-horizon outlet `sell_perennial_fruit`.
