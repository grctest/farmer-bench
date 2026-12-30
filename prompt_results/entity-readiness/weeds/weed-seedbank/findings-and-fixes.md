# Findings and fixes — weed seedbank

All findings are ranked by severity and are **source-verified** against current `src/`. No finding is runtime-probed or historical. Each finding carries an exact file/symbol fix and a positive and a negative regression scenario.

## Severity ladder used

- **Critical** — core-loop blocker, state corruption, harness crash or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable or major compliance gap.
- **Medium** — partial mechanic, hidden state or material agent friction.
- **Low** — localized schema/document/helper drift.

## Summary

| ID | Severity | Stage | Title |
| --- | --- | --- | --- |
| WD-01 | **High** | 4, 5, 8 | Zoned chemical spray never debits the persisted field seedbank |
| WD-02 | **Medium** | 2 | Cover-crop stands still earn escape growth (net +0.01/day) |
| WD-03 | **Medium** | 2 | Recent chemical control is not counted by the escape gate |
| WD-04 | **Medium** | 4, 5 | Zone-scoped `weed` orders double-apply the seedbank reduction |
| WD-05 | **Low** | 6, 7 | Mechanical weed rejections omit `enablingTool` |
| WD-06 | **Low** | 3, 6 | Advisory next-season projections disagree between alert and status reads |
| WD-07 | **Low** | 4 | Weed-ladder catalog override seam is unreachable |
| WD-08 | **Low** | 4, 8 | Published weed-tool labour hours are advisory only |

---

## WD-01 — High: Zoned chemical spray never debits the persisted field seedbank

**Stages:** 4 (control decision and economics), 5 (persistence), 8 (profit and invariants).

**Evidence (source-verified).**
- Every opening field carries realistic zones (`scenario.ts:730–750`), so the canonical opening is zoned.
- On a zoned field, the scheduler sends `spray` through per-zone DE completion and **skips** the whole-field completion that owns the seedbank branch: `src/farmbench/engine/scheduler/index.ts:2657–2701` (`deGated && deZoned` → `applyZoneDECommit` per zone; `!(deGated && deZoned)` guard on `applyCropWorkOrderCompletion`).
- The zone spray path is `case 'spray'` → `applySprayToZones` → `sprayOutcomeForCell` (`src/farmbench/engine/crop-zone-commit.ts:1886–1932`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:717–796, 820`). `sprayOutcomeForCell` has **no** `isHerbicide` reduction branch: at efficacy ≥ 0.85 and stage ≤ medium it returns `weedSeedbankAfter = input.seedbank` unchanged.
- The zone write (`writeZonePlots` → `writeZones`, `crop-zone-commit.ts:2069–2100; 283–315`) updates `zone.weedSeedbank` only; there is no roll-up to `field.weedSeedbank` (`rollupZoneScalars` is read-only for `get_zones`, `field-zones.ts:254–295, 555`).
- `field.weedSeedbank` is the authoritative scalar used by the live tick (`agronomy.ts:1513`), the yield penalty (`yield.ts:384–393`), `get_field_status`/observation (`observability.ts:441–503`; `observe-views.ts:5470–5595`) and the invariant (`invariants.ts:750–790`). None of them see the zone value.
- The work order is still charged: `weedCompletionCharges` / `weedPassChargeCents` posts `crop_protection` via `settleAgronomyCharges` (`agronomy.ts:804, 2419`). So the agent pays 2,800 ¢/ac and the field-level seedbank (and therefore the yield penalty) is unchanged.

**Impact:** the chemical half of the weed-control decision is dead at the state level for the canonical opening. A full-rate herbicide pass that passes every gate (scouting, threshold, label, duplicate, funds) produces no seedbank reduction, no yield recovery and a real cash debit. This is an advertised capability (the prompt's control-decision stage and the tool description) that does not change the persisted variable. It is not money minting and does not corrupt state, so **High**, not Critical.

**Root cause:** duplicated spray-seedbank math split across two paths; only the whole-field `applySprayWorkOrder` (`crop-operations.ts:1236–1258`) implements the herbicide 50 % kill, and the zoned path never mirrors it or rolls the field value up.

**Fix (exact):**
1. Extract the whole-field post-spray seedbank math from `src/farmbench/engine/crop-operations.ts` (the `preSprayStage`/`isHerbicide` branch at lines ~1141–1158 and ~1236–1258) into a shared pure helper, e.g. `weedSeedbankAfterSpray({ seedbank, preStage, isHerbicide, efficacy, rateVsLabel })` in `src/farmbench/engine/application-constraints.ts` (exported), and call it from both `applySprayWorkOrder` and `sprayOutcomeForCell`.
2. In `src/farmbench/engine/crop-zone-commit.ts` `applyZoneDECommit` `case 'spray'`, after `writeZonePlots`, set `field.weedSeedbank` to the acres-weighted roll-up of the updated zones (`rollupZoneScalars(sprayedZones).weedSeedbank ?? field.weedSeedbank`) so the authoritative field scalar reflects the zone result. (Alternatively, call the shared helper once with the field value and write both fields; the roll-up is the minimal, consistent fix.)
3. Add a contract check that a zoned spray and an unzoned spray of the same field/efficacy yield the same `field.weedSeedbank` delta.

**Regression — positive:** create the canonical `F-001` (2 zones) at `field.weedSeedbank = 0.6` with a `weed`-guild herbicide spray at full label rate and efficacy 1.0; after the scheduler completes the order, assert `field.weedSeedbank` ≈ 0.3 (0.6 × 0.5) and every zone's seedbank reduced accordingly, and that the ledger posted exactly one `crop_protection` line for the order.
**Regression — negative:** the same field with an insecticide (non-herbicide) product must leave `field.weedSeedbank` unchanged at 0.6 after completion (no accidental herbicide-kill branch), and an unzoned control field with the same herbicide must yield the same delta.

---

## WD-02 — Medium: Cover-crop stands still earn escape growth (net +0.01/day)

**Stage:** 2 (dynamics and live callers).

**Evidence (source-verified).**
- `src/farmbench/engine/agronomy.ts:1513–1522`: `escaped: field.cropStand !== undefined && !weedControl && field.cropStand.stage !== 'failed'` and `coverCrop: cropId === 'cover_mix' || cropId === 'alfalfa'`, `days: 1 / 4`.
- `src/farmbench/engine/soil.ts:1272–1278`: `growth = (escaped ? 0.06 : 0.01) * days`; `control = controlled ? 0.18 : 0`; `cover = coverCrop ? 0.05 * days : 0`.
- For a live cover stand with no weed pass: daily delta = `+0.06 − 0.05 = +0.01` (per tick `+0.0025`), clamped at 1. So cover suppresses the growth rate but the seedbank still rises — cover can never reduce it. The documented intent ("suppressed by cover") is not met.

**Impact:** a cover-crop rotation cannot be used to draw down the seedbank regardless of duration; the agent's most economical weed-suppression choice fails to produce a decline. This is a partial mechanic, not a dead one (the cover term is applied), so **Medium**.

**Fix (exact):** in `src/farmbench/engine/agronomy.ts` (`advanceWeedSeedbank` call at ~1513) define `escaped` as `field.cropStand !== undefined && !weedControl && field.cropStand.stage !== 'failed' && !coverCrop`, where `coverCrop` is the same predicate used for the cover term (computed once before the call). That makes a cover stand's daily delta `+0.01 − 0.05 = −0.04/day` instead of `+0.01`. Do not change the `advanceWeedSeedbank` kernel signature.

**Regression — positive:** a field with an established `cover_mix` stand (no weed pass, no crop failure) and seedbank 0.6 must, after N nightly agronomy ticks, be strictly lower than 0.6 (or 0 at the clamp).
**Regression — negative:** a corn field in the same state with no weed pass must still increase by the escaped rate (0.06/day) — the fix must not change non-cover dynamics.

---

## WD-03 — Medium: Recent chemical control is not counted by the escape gate

**Stage:** 2 (dynamics and live callers).

**Evidence (source-verified).**
- `weededRecently` (`agronomy.ts:455–478`) matches only `order.operation === 'weed'` and `status === 'complete'` within `WEED_CONTROL_FRESHNESS_DAYS` (21 d). Sprays (`operation === 'spray'`) are never counted.
- `advanceWeedSeedbank` sets `escaped = cropStand !== undefined && !weedControl && ...` (`agronomy.ts:1508–1514`), so the tick after a successful full-rate herbicide pass still uses `escaped: true`, i.e. `+0.06/day` growth instead of `+0.01/day`, even though the seedbank was just halved and the spray path knows it was a weed-guild herbicide (`sprayDriftDecision` / `sprayControlRecently` logic exists elsewhere).

**Impact:** a successful chemical program does not suppress the escape growth term for the standard 21-day window; the agent that pays the highest per-acre cost (herbicide 2,800 ¢/ac) still gets the escaped-growth rate. Combined with WD-01 this makes the chemical branch strictly worse than mechanical. **Medium** (partial mechanic; the seedbank is still reduced on the unzoned path by `applySprayWorkOrder`).

**Fix (exact):** add a chemical analogue of `weededRecently`, e.g. `sprayedWeedRecently(workOrders, fieldId, clock)` in `src/farmbench/engine/agronomy.ts` that matches `operation === 'spray'`, `status === 'complete'`, within the freshness window, and whose `effectData` targets the weed guild (`effectData.kind === 'spray_field'` and the product's `pestGuildForProduct === 'weed'`). Use `const weedControl = weededRecently(...) || sprayedWeedRecently(...)` at `agronomy.ts:1505`. Alternatively extend `weededRecently` to accept the weed-guild flag on the order. Only suppress escape when the pass was above threshold (`rateVsLabel >= 1` and no underdose flag), so under-dosed sprays still escape.

**Regression — positive:** after a completed, full-rate, weed-guild herbicide pass on a field with a stand, the next 21 days of `advanceWeedSeedbank` must use the non-escape growth (`+0.01/day`) — a tick amount of 0.0025 per tick before control/cover terms.
**Regression — negative:** after the 21-day window (or after an under-dosed/low-efficacy pass), escape growth must resume at `+0.06/day`; and a non-weed spray alone must not set `weedControl`.

---

## WD-04 — Medium: Zone-scoped `weed` orders double-apply the seedbank reduction

**Stages:** 4, 5.

**Evidence (source-verified).**
- `ZONE_COMMITTABLE_OPS` includes `'weed'` (`src/farmbench/engine/scheduler/zone-commit.ts:17–26`); `applyProportionalFieldEffect` `case 'weed'` multiplies `field.weedSeedbank` by `0.5 ** fraction` at each zone commit (`zone-commit.ts:121–127`).
- `'weed'` is **not** in `ZONE_DE_OPS` (`src/farmbench/engine/crop-zone-commit.ts:159–167`), so the scheduler does not skip the whole-field completion; `applyCropWorkOrderCompletion` runs at order completion and applies `mechanicalSeedbankAfter` again (`crop-operations.ts:1847–1868`).
- Work orders can be zone-scoped (`src/farmbench/tools/registry-work-orders.ts:1232, 1333`, `zoneRequest.zones`), so a `weed` order carrying zones hits both reductions. Result: two sequential halvings (`0.5` from the zone commit(s) and another `0.5` at completion) for one pass.

**Impact:** for the zone-scoped path the seedbank is over-reduced (a hidden state inconsistency; mistakes cannot be undone) and the work order's own reported effect disagrees with the field. The whole-field path (no zones) is unaffected. **Medium** because it requires a zone-scoped weed order and is not the default path.

**Fix (exact):** pick one owner. Minimal fix: remove `'weed'` from `ZONE_COMMITTABLE_OPS` (`scheduler/zone-commit.ts:17–26`) so only the whole-field completion applies the reduction (matching that `weed` is not a zone DE op). If per-zone weeds are wanted, add `'weed'` to `ZONE_DE_OPS` and give `crop-zone-commit.ts` a `case 'weed'` that uses `mechanicalSeedbankAfter` per zone and skips the whole-field completion (the scheduler guard already skips it for DE ops).

**Regression — positive:** a zone-scoped `weed` order covering all zones with the weeder (efficacy 1) must reduce `field.weedSeedbank` exactly once (~0.5 × the starting value), not twice (~0.25 ×).
**Regression — negative:** a whole-field `weed` order must be unchanged (~0.5 × start), and per-zone partial coverage must compose so that committing every zone equals the whole-field multiplier (the existing `zoneFactor` invariant).

---

## WD-05 — Low: Mechanical weed rejections omit `enablingTool`

**Stages:** 6, 7.

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-activation.ts:922` (`HOE_NON_ROW_CROP`) and `:985` (`WEED_TOO_LARGE_FOR_MECHANICAL`) return rejections with `code`, `message` and data but no `enablingTool`. Neighbouring gates do include it (`WEED_PRESSURE_BELOW_THRESHOLD` → `scout_field` at :977; `IMPLEMENT_INCOMPATIBLE` → `configure_machine` at :1399).
- No dispatcher auto-adds `enablingTool`, so the agent must infer the next tool from the message.

**Impact:** specific, non-destructive rejections remain, but the machine-readable next step is missing for the two most common mechanical dead-ends. **Low** (payload/UX drift).

**Fix (exact):** add `enablingTool: 'spray_field'` to both rejection payloads (`WEED_TOO_LARGE_FOR_MECHANICAL`) and `enablingTool` appropriate to a row/spacing fix (for `HOE_NON_ROW_CROP` and `ROW_SPACING_MISMATCH`, `configure_machine`; for `CANOPY_CLOSED`, `scout_field`) in `registry-work-order-activation.ts:922–990`.

**Regression — positive:** activating a hoe on a non-row crop (or a mechanical pass on a seedbank > 0.5) must return `rejected` with `enablingTool` present and unchanged state.
**Regression — negative:** a below-threshold order must still return `WEED_PRESSURE_BELOW_THRESHOLD` with `enablingTool: 'scout_field'` (the new payloads must not overwrite the existing one).

---

## WD-06 — Low: Advisory next-season projections disagree between alert and status reads

**Stages:** 3, 6.

**Evidence (source-verified).**
- `weedManagementAlerts` calls `projectWeedSeedbank({ initial: seedbank, seasons: 1 })` with no `controlsPerSeason` (`observe-alerts.ts:2876–2880`) → defaults to `escapesPerSeason = 1, controlsPerSeason = 1`.
- `weedRiskView` (`observability.ts:497`) and the field observation view (`observe-views.ts:5512`) call `projectWeedSeedbank({ initial, seasons: 3, escapesPerSeason: 1, controlsPerSeason: 0 })`.
- The alert message says "projected … next season" without stating the assumption; the status view says "three-season". Same field, same moment, different numbers.

**Impact:** purely advisory (settlement excludes projections, `observe.ts:5940`), so no money or state effect, but an agent comparing the alert and the status view sees inconsistent forecasts. **Low**.

**Fix (exact):** in `src/farmbench/engine/observe-alerts.ts` (`weedManagementAlerts`, ~2876) pass explicit `escapesPerSeason` and `controlsPerSeason` that match the status view's assumption (or add both to the alert `data` and message), and export the assumption constants from `application-constraints.ts` so both readers stay in lock-step. Alternatively derive the alert number from the same helper used by `weedRiskView`.

**Regression — positive:** for a given persisted seedbank, the alert's `projectedSeedbank` must equal `weedRiskView`'s first-season projection.
**Regression — negative:** the `weed_projection` alert must still be tagged `advisory: true` / excluded from `settlementBasis` and must never be persisted as a deadline.

---

## WD-07 — Low: Weed-ladder catalog override seam is unreachable

**Stage:** 4.

**Evidence (source-verified).**
- `scout_field` computes `weedLadder` via `weedLadderCostOrdering` + `weedToolEconomics` and reports `weedLadderSource: 'catalog' | 'constants'` (`field-work.ts:1035–1048`). `weedEconomicsFromCatalogRow` is the catalog seam.
- No `weedLadder` key exists in any catalog data loaded by `loadCatalogBundle`, and `field-work.ts` casts the row type without a loader key; hence `weedLadderSource` is always `'constants'` in practice (source-derived: the lookup has no catalog source to succeed against).
- Design docs (`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`) describe the ladder in terms of constants; the catalog override seam is dead code.

**Impact:** a maintenance seam that looks data-driven is unreachable; an agent that trusted `weedLadderSource === 'catalog'` would be misled, and any future catalog change to weed economics silently has no effect. **Low** (dead seam/helper drift).

**Fix (exact):** either (a) add a `weedLadder` / `weed_economics` row to the catalog (e.g. `catalog/equipment.json`/`catalog/inputs.json` + `catalog/loader.ts` type + `loadCatalogBundle` wiring) and consume it in `weedEconomicsFromCatalogRow` / `field-work.ts`, or (b) remove `weedLadderSource`/`weedEconomicsFromCatalogRow` and the `'catalog'` alternative, stating constants-only in the tool description. Choose (a) if the ladder is intended to be catalog-tunable; pick one and add a loader test.

**Regression — positive:** with a catalog row overriding a weed tool's cost/hours, `scout_field` must return the overridden numbers and `weedLadderSource: 'catalog'`.
**Regression — negative:** with no catalog row, the constants must be returned with `weedLadderSource: 'constants'` and the existing cost ordering (`weedLadderCostOrdering`) unchanged.

---

## WD-08 — Low: Published weed-tool labour hours are advisory only

**Stage:** 4, 8.

**Evidence (source-verified).**
- `WEED_TOOL_ECONOMICS` carries `labourHoursPerAcre` (weeder 0.4, hoe 0.6, herbicide 0.1) and `scout_field`'s ladder plus the catalog row quote them (`application-constraints.ts:1619`; `field-work.ts:1035–1048`).
- Work-order duration is driven by machine capacity/acre rate, not by `labourHoursPerAcre`; no scheduler/cost path reads that field (searched; only the ladder/description references it). Labour hours are never scheduled or billed.

**Impact:** the economics surface advertises a labour cost that is not charged; an agent's comparative ladder (`weeder 0.4 h/ac` vs `hoe 0.6 h/ac`) overstates a differentiator that has no money or scheduling effect. **Low** (advisory data drift; the material costs — per-acre charges — are real).

**Fix (exact):** either feed `labourHoursPerAcre` into the work order's duration/labour requirement (scheduler work-order duration or the `weed-pass-order` ledger line) so the quoted hours are real, or remove `labourHoursPerAcre` from the ladder/scout payload and label the economics as per-acre cash cost only. Update the `scout_field` description accordingly.

**Regression — positive:** the ladder's quoted hours for a tool must equal the hours the scheduler actually consumes for that order (or the field is removed and no hour value is exposed).
**Regression — negative:** a mechanical pass's per-acre cash charge must remain the published 800 / 1,400 ¢/ac (the fix must not change the cash price).

---

## Cross-cutting fix order

1. **WD-01** first — it is the only High and blocks the chemical half of the loop on every opening.
2. **WD-02 / WD-03** — both edit the single `advanceWeedSeedbank` call in `agronomy.ts`; land together.
3. **WD-04** — single-line ownership fix for zone-scoped weed orders.
4. **WD-05 / WD-06 / WD-07 / WD-08** — Low payload/consistency/cleanup items.
