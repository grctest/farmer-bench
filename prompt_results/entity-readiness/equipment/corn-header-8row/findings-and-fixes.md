# Findings and fixes — corn_header_8row

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 0 · Medium 4 · Low 2.

Stale prior-audit claims re-derived as **not current**: combine-mount gap (now `machinery.ts:759-770`), uncharged switch hour (now `machinery-configure.ts:626-644`), unreachable 18% mismatch (now `registry-work-order-harvest.ts:219-252,404` → `harvest.ts:578-607`), absent `repairStructureToolEntries` (now `machinery-repair.ts:561`), storm/cold skips (now remediated) and caller-controlled capacity (now `registry-work-orders.ts:705-749`).

---

## CH-01 (Medium) — Combine setting windows are a frozen constant and the live gate is looser

**Current:** `engine/machinery.ts#COMBINE_SETTING_WINDOWS` (`machinery.ts:1353-1359`: 4–20 mm, 600–1200 rpm, ≤8 kph) is a constant, not persisted config. `engine/harvest.ts#combineSettingsInBounds` (`harvest.ts:309-325`: 0–30 mm, 400–1500 rpm, 2–12 kph) is the live gate (`registry-work-order-harvest.ts:340`, `registry-work-order-activation.ts:923`); settings are observable (`tools/registry/machinery.ts:762`).

**Required / fix:** Move windows into a persisted config field read by both `combineSettingsInBounds` and `engine/machinery.ts#combineRotorLossPct` (`:1381-1397`); retain one debit site (`machinery-system.ts#applyCombineLoss`, `:1164`).

- Positive regression: A 30 mm concave is rejected `COMBINE_SETTINGS_OUT_OF_BOUNDS`; an in-window setup prices zero rotor loss.
- Negative regression: Exactly one loss debit per lot (`combineLossApplied` at `crop-completion.ts:2217` and `machinery-system.ts:1247`).

## CH-03 (Medium) — Lodging loss is weather-derived, not a persisted stand condition

**Current:** `engine/harvest.ts#combineLossFromSettings` accepts `lodgingPct` (`harvest.ts:290-297`, additive capped at 6%) but the caller derives it from wind/precipitation via `lodgingPercentFromWeather` (`crop-completion.ts:1860-1872`); no stand-lodging field is carried on harvest effect data and `buildObservation` publishes trafficability only (`observe.ts:512,533`).

**Required / fix:** Carry persisted `lodgingPct`/`standCondition` from field state into `effectData` and publish a pre-commit lodging alert in `engine/observe-alerts.ts`.

- Positive regression: A lodged stand produces higher `rotorLossPct` and a smaller lot than a standing stand at identical settings.
- Negative regression: A standing, stone-free stand at ≤8 kph keeps the base loss and raises no alert.

## CH-04 (Medium) — Published resale anchor is not the cash realisation for the 8-row header

**Current:** Opening `resaleValueCents` is persisted verbatim (`scenario.ts:400`, invariant `:419-434`), but live cash quotes use `engine/machinery.ts#realisticResaleValueCents` (`:477-491`) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`) plus hours/age via `transaction-friction.ts#appraisalResaleCents` (`:127-142`).

**Required / fix:** Publish both the catalog book anchor and haircut-adjusted cash realisation; keep sale handlers reading the engine value and document the priority.

- Positive regression: A sale quote equals the haircut-adjusted engine value and NAV uses the book basis without a double haircut.
- Negative regression: No agent prices a sale from the catalog anchor alone or applies the 25% haircut twice.

## CH-06 (Medium) — `corn_early` scope is literal; the alias does not widen cover to soybeans

**Current:** `headerCoversCrop` (`machinery.ts:797-802`) is a literal `crop_scope.includes`; `corn_header_8row` lists `corn`, `corn_early`, `sorghum`, `sunflower` (`equipment.json:820`). Forced mismatches are priced by `headerMismatchOutcome` (`harvest.ts:330-360`), not by alias expansion.

**Required / fix:** Document `corn_early` as crop-logic alias only, keep `headerCoversCrop` literal, and add a forced-soybean mismatch regression.

- Positive regression: A `mismatchOverride` on soybeans yields `round(yield*0.82)` with 5% dockage; a normal order is refused `IMPLEMENT_INCOMPATIBLE`.
- Negative regression: No alias mapping lets `corn_early` cover small grains silently.

## CH-02 (Low) — `corn_header_8row` 8 kph rating is inferred, not catalog-published

**Current:** `catalog/data/equipment.json` sets `working_speed_kph: null` for both headers (grain `:776`, corn `:810`). Capacity falls back to `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` (`registry-work-orders.ts:734-740`); header width 6.1 m is read from the catalog (`:728-733`).

**Required / fix:** Publish `working_speed_kph: 8` in each equipment catalog entry so capacity derives from the header's own rating.

- Positive regression: A capacity plan for `corn_header_8row` uses 6.1 m × 8 kph from catalog rows.
- Negative regression: Removing the combine constant cannot silently lower `corn_header_8row` throughput.

## CH-05 (Low) — `repairStructureToolEntries` is a filter alias, not the header repair path

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1628`) and `repair_structure` only mutates `state.structures` (`machinery-repair.ts:297-395`). Header repair is `repair_machine` (`:41-295`).

**Required / fix:** Update tool map/prompt to cite `machinery-repair.ts#repairToolEntries` → `repair_machine`; state that the structure slice is documentation only.

- Positive regression: A spec link resolves to a registered tool and an agent repairs the combine-mounted header with `repair_machine`.
- Negative regression: No agent calls `repair_structure` on the combine-mounted header expecting success.
