# Findings and fixes — `corn_header_8row`

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, material friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 4 · Low 2.

## Resolved since the stale audit (do not re-report as open)
- **Lodging observability — FIXED.** `engine/observe-alerts.ts:1081-1104` now emits a pre-commit lodging alert; only the persisted-stand-condition half of the old finding remains (CH-03).
- Re-confirmed live: combine-only mount (`machinery.ts:701-794`), 1 h switch (`machinery.ts:636,777`), priced mismatch branch (`harvest.ts:347-360`), storm/cold damage with callers, source-owned capacity, distinct catalog entry, 700000¢ anchor persisted.

---

## CH-01 (Medium) — Published setting windows are a constant; live gate is looser
**Current:** `COMBINE_SETTING_WINDOWS` (`machinery.ts:1353-1359`: 4–20 mm, 600–1200 rpm, ≤8 kph) is a module constant; `combineSettingsInBounds` (`harvest.ts:309-325`: 0–30 mm, 400–1500 rpm, 2–12 kph) is the admission gate (`registry-work-order-harvest.ts:340`, `registry-work-order-activation.ts:923`). `combineRotorLossPct` (`machinery.ts:1374`) prices the constant window.
**Fix:** persist one window shared by gate and loss curve; single debit site `machinery-system.ts#applyCombineLoss:1205`.
- Positive regression: 30 mm concave rejected `COMBINE_SETTINGS_OUT_OF_BOUNDS`; in-window setup prices base loss only.
- Negative regression: one loss debit per lot.

## CH-03 (Medium, narrowed) — Lodging loss is weather-derived, not persisted stand condition
**Current:** `combineLossFromSettings` (`harvest.ts:248-297`) accepts weather-derived `lodgingPct` (`crop-completion.ts:1860-1873`); observability half is **fixed** (`observe-alerts.ts:1081-1104`).
**Fix:** carry persisted `lodgingPct`/`standCondition` on `effectData` so alert and loss share one value.
- Positive regression: lodged stand yields smaller lot and matching alert at identical settings.
- Negative regression: standing, stone-free stand at ≤8 kph raises no lodging alert.

## CH-04 (Medium) — Published resale anchor is not the cash realisation
**Current:** `realisticResaleValueCents` (`machinery.ts:477-491`) with `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (`:1503`) and hours/age depreciation prices sales; 700000¢ is a book anchor.
**Fix:** publish book and cash bases separately; keep handlers on the engine value.
- Positive regression: sale quote equals haircut-adjusted engine value; NAV uses book basis once.
- Negative regression: no double haircut or anchor-only pricing.

## CH-06 (Medium) — `corn_early` scope is literal; alias does not widen cover
**Current:** `headerCoversCrop` (`machinery.ts:797-802`) is a literal `crop_scope.includes`; the header lists `corn`, `corn_early`, `sorghum`, `sunflower` (`equipment.json:820`). A forced soybean run is priced by `headerMismatchOutcome` (`harvest.ts:347-360`: 18% loss, 5% dock), not by alias expansion. Behavior is correct but contradicts the "alias lets it cut soybeans cheaply" expectation.
**Fix:** document `corn_early` as crop-logic alias only; add a forced-soybean mismatch regression.
- Positive regression: `mismatchOverride` on soybeans yields `round(yield*0.82)` less 5% dock; a normal order is refused.
- Negative regression: no alias mapping lets `corn_early` cover small grains silently.

## CH-02 (Low) — 8 kph rating inferred, not catalog-published
**Current:** `working_speed_kph: null` for both headers (`equipment.json:776,810`); capacity falls back to `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` (`registry-work-orders.ts:740`).
**Fix:** publish `working_speed_kph: 8` in each header row.
- Positive regression: capacity uses 6.1 m × 8 kph from catalog rows.
- Negative regression: removing the combine constant cannot silently lower throughput.

## CH-05 (Low) — `repairStructureToolEntries` is a filter alias
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). Header repair is `repair_machine` (`machinery-repair.ts:41-295`).
**Fix:** cite `repairToolEntries` → `repair_machine`; label the slice documentation-only.
- Positive regression: spec link resolves to a registered tool; `repair_machine` repairs the header.
- Negative regression: no agent calls `repair_structure` on this header.
