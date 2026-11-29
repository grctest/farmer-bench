# Findings and fixes — Corn header (8-row) (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings (5) — active counts: Critical 0 · High 0 · Medium 4 · Low 1

#### GH-01 — Published setting windows are a constant; the live admission gate is looser [Medium]

Evidence class: source-verified. `COMBINE_SETTING_WINDOWS` (`engine/machinery.ts:1353-1359`: 4–20 mm, 600–1200 rpm, ≤8 kph) is a module constant used by `combineRotorLossPct` (`:1374`); the live gate `combineSettingsInBounds` (`engine/harvest.ts:309-325`: 0–30 mm, 400–1500 rpm, 2–12 kph) is called from `registry-work-order-harvest.ts:340` and `registry-work-order-activation.ts:936`. A 30 mm concave passes the gate but is not loss-priced as out-of-window..

**Fix:** Move the windows to a persisted config read by both `combineSettingsInBounds` and `combineRotorLossPct`; keep one debit site in `engine/machinery-system.ts#applyCombineLoss`.

**Positive regression:** A 30 mm concave is rejected `COMBINE_SETTINGS_OUT_OF_BOUNDS`; an in-window setup prices base loss only.

**Negative regression:** Exactly one loss debit per lot (stamp read at crop completion and machinery-system).

#### GH-03 — Loss input is weather-derived, not a persisted stand condition [Medium]

Evidence class: source-verified. `combineLossFromSettings` (`engine/harvest.ts:248-305`) accepts `lodgingPct` (additive, capped 6%), but its caller derives it from wind/precipitation via `lodgingPercentFromWeather` (`engine/crop-completion-harvest.ts:737`); no stand-lodging field is carried on harvest effect data. The observability half is fixed (`observe-alerts.ts:1081-1104`)..

**Fix:** Carry persisted `lodgingPct`/`standCondition` from field state into `effectData` so the alert and the loss debit share one value.

**Positive regression:** A lodged stand yields a smaller lot and a matching alert at identical settings.

**Negative regression:** A standing, stone-free stand at ≤8 kph keeps base loss and raises no lodging alert.

#### GH-04 — Published resale anchor is not the cash realisation [Medium]

Evidence class: source-verified. Opening `resaleValueCents` is persisted verbatim (`catalog/data/equipment.json#starting_fleet`), but live quotes use `engine/machinery.ts#realisticResaleValueCents:477-491` with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`) and hours/age via `transaction-friction.ts#appraisalResaleCents`. `lat.md/machinery-labor.md:61` documents the split..

**Fix:** Publish book and haircut-adjusted cash bases separately; keep sale handlers on `realisticResaleValueCents` and prevent a double haircut.

**Positive regression:** A sale quote equals the haircut-adjusted engine value and NAV uses the book basis once.

**Negative regression:** No agent prices the header from the catalog anchor alone or applies the 25% haircut twice.

#### CH-06 — `corn_early` scope is literal; the crop alias does not widen header cover [Medium]

Evidence class: source-verified. `headerCoversCrop` (`engine/machinery.ts:797-802`) is a literal `crop_scope.includes`; the header lists `corn`, `corn_early`, `sorghum`, `sunflower` (`catalog/data/equipment.json`). A forced soybean run is priced by `headerMismatchOutcome` (`engine/harvest.ts:347-360`: 18% loss, 5% dock), not by alias expansion. Behaviour is correct but contradicts the persona's 'alias lets it cut soybeans cheaply' expectation..

**Fix:** Document `corn_early` as a crop-logic alias only; add a forced-soybean mismatch regression.

**Positive regression:** `mismatchOverride` on soybeans yields `round(yield*0.82)` less 5% dock; a normal order is refused.

**Negative regression:** No alias mapping lets `corn_early` cover small grains silently.

#### GH-05 — `repairStructureToolEntries` is a filter alias, not the header repair path [Low]

Evidence class: source-verified. `tools/registry/machinery-repair.ts:572` exports `repairStructureToolEntries = repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1547`). Header repair is `repair_machine` (`machinery-repair.ts:44-295`)..

**Fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_machine` in the tool map; label the structure slice documentation-only.

**Positive regression:** The spec link resolves to a registered tool and the header is repaired with `repair_machine`.

**Negative regression:** No agent calls `repair_structure` on a combine-mounted header expecting success.


## Now-fixed items (claim re-verified as resolved)

**Lodging pre-commit alert (resolved).** `engine/observe-alerts.ts:1081-1104` emits `crop:lodging:<field>` before commitment when weather-derived lodging ≥30. Only the persisted-stand-condition half of the old finding remains. source-verified.

Re-confirmed live: combine-only mount and crop scope (`engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`), ~1 h header switch (`HEADER_SWITCH_HOURS`), priced mismatch branch (`engine/harvest.ts#headerMismatchOutcome:347`), storm/cold damage with live callers (`engine/infrastructure-assets.ts#applyMachineStormDamage`, `engine/machinery-system.ts#applyMachineColdExposure`), source-owned work-order capacity (`tools/registry-work-orders.ts:736-744`) and distinct catalog entry with a persisted condition-60 / resale anchor. source-verified.

**8 kph catalog publication (resolved).** `catalog/data/equipment.json` now sets `working_speed_kph: 8` on both `grain_header_20ft` and `corn_header_8row`; the `registry-work-orders.ts:736-744` fallback to `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` is no longer the only speed source. The stale GH-02/CH-02 claim is withdrawn. source-verified.

## Withdrawn / downgraded historical claims

- CH-02 ('8 kph rating inferred') is withdrawn — see resolved list.
- Old 'lodging entirely unobservable' claim is withdrawn; only the persisted-stand half remains.

Every open finding above was re-derived from current source at re-audit time; no finding was carried over on prior-report authority alone.
