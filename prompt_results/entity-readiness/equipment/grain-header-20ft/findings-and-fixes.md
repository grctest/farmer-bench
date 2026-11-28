# Findings and fixes — `grain_header_20ft`

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or economically exploitable; **Medium** = partial mechanic, hidden state, material friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 3 · Low 2. Evidence class on every finding: **source-verified**.

## Resolved since the stale audit (do not re-report as open)
- **Lodging observability — FIXED.** `engine/observe-alerts.ts:1081-1104` now emits `crop:lodging:<field>` before commitment when `lodgingPercentFromWeather >= 30`; the stale claim that `buildObservation` published trafficability only is no longer true. Only the persisted-stand-condition part of the old finding remains (GH-03).
- Already-fixed before prior audit, re-confirmed live: combine-only mount (`machinery.ts:701-794`), 1 h switch charge (`machinery.ts:636,777`; `machinery-configure.ts`; `work-order-activation.ts:1442`), priced mismatch branch (`harvest.ts:347-360`; `registry-work-order-harvest.ts`), storm/cold damage with live callers (`machinery-system.ts`, `infrastructure-assets.ts`), source-owned work-order capacity (`registry-work-orders.ts`), distinct catalog entry and 800000¢ persisted resale.

---

## GH-01 (Medium) — Published setting windows are a constant; the live gate is looser
**Current:** `engine/machinery.ts#COMBINE_SETTING_WINDOWS` (`machinery.ts:1353-1359`: 4–20 mm, 600–1200 rpm, ≤8 kph) is a module constant. The live admission gate `engine/harvest.ts#combineSettingsInBounds` (`harvest.ts:309-325`: 0–30 mm, 400–1500 rpm, 2–12 kph) is called from `registry-work-order-harvest.ts:340` and `registry-work-order-activation.ts:923`. `combineRotorLossPct` (`machinery.ts:1374`) prices the constant window; a 30 mm concave passes the gate but is not loss-priced as out-of-window until settlement.
**Fix:** move the windows to a persisted config field read by both `combineSettingsInBounds` and `combineRotorLossPct`; keep a single debit site in `engine/machinery-system.ts#applyCombineLoss` (`machinery-system.ts:1205`).
- Positive regression: a 30 mm concave is rejected `COMBINE_SETTINGS_OUT_OF_BOUNDS`; an in-window setup prices base rotor loss only.
- Negative regression: exactly one loss debit per lot (stamp read at `crop-completion.ts` and `machinery-system.ts:1247`).

## GH-03 (Medium, narrowed) — Loss input is weather-derived, not a persisted stand condition
**Current:** `combineLossFromSettings` (`harvest.ts:248-297`) accepts `lodgingPct` (additive, capped 6%), but the caller derives it from wind/precipitation via `lodgingPercentFromWeather` (`crop-completion.ts:1860-1873`); no stand-lodging field is carried on harvest effect data. The old observability half is **fixed** (pre-commit alert at `observe-alerts.ts:1081-1104`).
**Fix:** carry persisted `lodgingPct`/`standCondition` from field state into `effectData` so the alert and the loss debit share one value.
- Positive regression: a lodged stand yields a smaller lot and a matching alert at identical settings.
- Negative regression: a standing, stone-free stand at ≤8 kph keeps base loss and raises no lodging alert.

## GH-04 (Medium) — Published resale anchor is not the cash realisation
**Current:** opening `resaleValueCents` is persisted verbatim, but live quotes use `engine/machinery.ts#realisticResaleValueCents` (`machinery.ts:477-491`) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`machinery.ts:1503`) and hours/age via `transaction-friction.ts#appraisalResaleCents`. The 800000¢ figure is a book anchor, not the cash a sale posts.
**Fix:** publish book and haircut-adjusted cash bases separately; keep sale handlers on `realisticResaleValueCents` and prevent a double haircut.
- Positive regression: a sale quote equals the haircut-adjusted engine value and NAV uses the book basis once.
- Negative regression: no agent prices the header from the catalog anchor alone or applies the 25% haircut twice.

## GH-02 (Low) — 8 kph rating is inferred, not catalog-published
**Current:** `catalog/data/equipment.json` sets `working_speed_kph: null` for both headers (grain `:776`, corn `:810`). Capacity falls back to `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` (`registry-work-orders.ts:740`); width 6.1 m is catalog-sourced (`:728-733`).
**Fix:** publish `working_speed_kph: 8` in each header row so capacity derives from the header's own rating.
- Positive regression: a capacity plan uses 6.1 m × 8 kph from catalog rows.
- Negative regression: removing the combine constant cannot silently lower header throughput.

## GH-05 (Low) — `repairStructureToolEntries` is a filter alias, not the header repair path
**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). Header repair is `repair_machine` (`machinery-repair.ts:41-295`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_machine` in the tool map; label the structure slice documentation-only.
- Positive regression: the spec link resolves to a registered tool and the header is repaired with `repair_machine`.
- Negative regression: no agent calls `repair_structure` on a combine-mounted header expecting success.
