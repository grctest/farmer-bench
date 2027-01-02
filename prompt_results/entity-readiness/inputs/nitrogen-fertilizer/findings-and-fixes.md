# Findings and fixes — nitrogen fertilizer (`fertilizer-n`)

Re-derived from current source on 2026-12-29. Evidence class: **source-verified** for every finding. No runtime probe was run (no operator authorisation). Prior finding IDs from the post-remediation note are referenced where the code contradicts the claim.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

---

## F-N1 (Critical) — Zoned whole-field fertilizer under-consumes inventory

**Claim.** `fertilise_field` without `zones`/`zoneId` on a zoned field (the default: `buildStartingState` attaches two zones to `F-001`, `SPATIAL_DEFAULTS.zonesEnabled = true`) applies N to every zone at the full rate but consumes only `rate × 1` lb per zone from inventory.

**Evidence (source-verified).**
- `src/farmbench/engine/crop-zone-commit.ts#consumeFertilizer` line 2126:
  `const zoneAcres = order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 1;`
- Whole-field orders have `order.zones === undefined` (`resolveZoneRequest` returns `{ acres }` without `zones` at `src/farmbench/tools/registry-work-order-zones.ts:206`; `createOperationWorkOrder` only spreads `zones` when defined, `registry-work-orders.ts:1333`).
- The scheduler routes whole-field `fertilize` orders per zone (`scheduler/index.ts:2674–2682`) and skips `applyCropWorkOrderCompletion` (line 2679).
- `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:528`) applies the full `rateLbPerAcre` to each zone's soil.
- Result: a 40 ac field (2 × 20 ac zones) at 148 lb/ac consumes `2 × 148 = 296 lb` instead of `5,920 lb` — ~95% of the purchased N remains in inventory for reuse.

**Fix.** In `src/farmbench/engine/crop-zone-commit.ts#consumeFertilizer` (and the analogous `consumeSpray`), derive acres from the zone, not a constant fallback:
- pass the target zone's acres from the caller (`zones.find((z) => z.id === zoneId)?.acres`) and fall back to `(order.acres * zone.acres) / field.acres` for legacy data, never `1`;
- throw/return a refusal if the resolved zone acres are missing instead of silently consuming 1 acre.

**Regression scenarios.**
- *Positive:* fixed-seed opening state (F-001, 40 ac, zones Z-01/Z-02 20 ac each), buy 6,000 lb `fertilizer-n`, book a whole-field `fertilise_field` at 148 lb/ac, complete the order; assert remaining inventory = 6,000 − 5,920 = 80 lb and that the order's reserved/consumed quantity reconciles.
- *Negative:* the same order made zone-targeted (`zones: ['Z-01']`, 20 ac) must consume exactly 2,960 lb and leave 3,040 lb; a zone-less order must never consume `rate × 1 × zoneCount`.

---

## F-N2 (High) — Zoned fertilize never posts the `fertilizer` expense

**Claim.** On the default zoned path the inventory lot is reduced, but no ledger entry (`debit fertilizer / credit inventory`) is posted. The income statement omits the application cost and the ledger `inventory` account overstates the asset.

**Evidence (source-verified).**
- `applyZoneDECommit` `case 'fertilize'` (`src/farmbench/engine/crop-zone-commit.ts:1858–1878`) calls `applyFertilizerToZones` + `consumeFertilizer`; `consumeFertilizer` (line 2119) returns `{ ...state, inventory }` with no `postLedgerEntry`.
- The whole-field path posts it in `applyFertilizerWorkOrder` (`crop-operations.ts:595–613`), but the scheduler skips `applyCropWorkOrderCompletion` for `deGated && deZoned` (`scheduler/index.ts:2679`).
- `assertLedger` (`invariants.ts:1310`) does not reconcile the `inventory` account against lot values, so the drift passes every invariant.
- Consequence: `get_financial_report` / `get_balance_sheet` show zero fertilizer expense and a stale inventory balance; NAV is unaffected only because `computeNav` reads lot `valueCents` (`scoring.ts:852`).

**Fix.** Post the expense in the zoned settlement, ideally from one shared helper used by both paths:
- in `src/farmbench/engine/crop-zone-commit.ts#consumeFertilizer` (or a new `settleFertilizerApplicationExpense` shared with `crop-operations.ts#applyFertilizerWorkOrder`), compute the consumed lot value returned by `consumeFertilizer` and call `postLedgerEntry(ledger, completedClock, 'Apply <product> (<orderId>)', [debit fertilizer, credit inventory])`, accumulating per-zone cost so the whole order posts once (idempotent via a per-order marker on the work order or an exact per-zone key).
- keep whole-field posting as-is; do not double-post when an order has `zones`.

**Regression scenarios.**
- *Positive:* a fixed-seed whole-field `fertilise_field` completion on F-001 posts exactly one `fertilizer` debit equal to the consumed lot value and one `inventory` credit, and `get_balance_sheet` inventory equals the remaining lot value.
- *Negative:* re-running the same tick / re-entering the zone commit must not post a second entry; a zone-targeted order must post exactly one entry per consumed lot value.

---

## F-N3 (Medium) — Synthetic-N pH drift and crop-side effects skipped on the zoned path

**Claim.** `acidificationPhDelta` is applied only in `applyFertilizerWorkOrder` (whole-field). On the default zoned path the soil pH never drifts from N. The same skip drops `phosphorusStratification` updates, `proteinInputs` (barley N→protein), and `markPrescriptionsApplied` from zoned completion.

**Evidence (source-verified).**
- `src/farmbench/engine/crop-operations.ts:582–594` (pH), `:621–654` (barley protein), `:668–674` (P stratification), `:677–682` (`markPrescriptionsApplied`) — all inside `applyFertilizerWorkOrder`.
- `applyZoneDECommit` (`crop-zone-commit.ts:1858–1880`) updates zone soil and inventory only.
- `lat.md/crops.md` lines 17–19 document synthetic-N pH drift as live through `applyFieldOperationCompletion`; that handler does not contain it, and the zoned path bypasses both.

**Fix.** Move the pH/protein/stratification/prescription side effects into a shared post-application helper (`applyFertilizerCropEffects`) and call it from both `applyFertilizerWorkOrder` and `applyZoneDECommit` (per zone, using zone soil pH for zoned fields), and correct the `lat.md/crops.md` symbol location.

**Regression scenarios.**
- *Positive:* applying 148 lb/ac N to F-001 decreases `field.soil.ph` (or each `zoneSoils[id].ph`) by `acidificationPhDelta(148)` minus the 4.5 floor, and a barley stand's `proteinInputs` accumulates the pass.
- *Negative:* applying the same N to an unzoned field and a zoned field must produce the same pH delta per treated acre; a P2O5 application on zoned soil must update `phosphorusStratification`; a prescription-bound application must mark the prescription applied.

---

## F-N4 (Medium) — Expiry has no state producer and a caller-controlled block

**Claim.** Fertilizer lot expiry cannot be produced by persisted state (`productExpiryDay` is declared but never written by `src/`), while a caller-supplied `expiredStock: true` still blocks the order even though `expiredStock` is a declared read-only ignored argument. This contradicts the "post-remediation" note that caller expiry/override args are ignored and only persisted lot markers block.

**Evidence (source-verified).**
- `src/farmbench/engine/state/storage-state.ts:216` declares `productExpiryDay`; `rg` across `src/` finds only reads (`nutrient-timing.ts:426`, `:430`), no writer (the only writer in the tree is a test fixture, `tests/precision-inputs.test.ts:142`).
- `src/farmbench/tools/registry-work-orders.ts:1590–1614`:
  `const expiredFromLotMarker = expiredStockRaw === true || reservedLots.some(...)`; `isFertilizerProductExpired` receives `expiredStock: true` when the caller asks.
- `expiredStock`, `expired_stock`, `expired`, `expiryDay`, `expiry_day` are all in `READ_ONLY_IGNORED_ARG_KEYS` (`input-schema-fallbacks.ts:953`) and are echoed as `ignoredArgs` (`registry-work-orders.ts:1413–1433`).

**Fix.**
- Persist expiry at delivery: in `src/farmbench/engine/input-market.ts#deliverDueInputOrders`, stamp `productExpiryDay` for `fertilizer` lots from the catalog (or a published shelf-life rule), and expose it in `get_inventory`.
- In `createFertilizerWorkOrder`, stop reading `expiredStockRaw`; use only persisted lot markers (`productExpiryDay`/`expiryDay`/`expired` on the lot). Keep the caller keys echoed in `ignoredArgs` (or reject them).

**Regression scenarios.**
- *Positive:* a lot delivered with `productExpiryDay` in the past must fail booking with `EXPIRED_PRODUCT` and leave state unchanged; a lot inside its shelf life must be accepted.
- *Negative:* calling `fertilise_field` with `expiredStock: true` on a fresh lot must NOT block (it is ignored and echoed); only a persisted marker may block.

---

## F-N5 (Medium) — Caller hints set the persisted retention factor

**Claim.** The persisted `nitrogenRetentionFactor` is derived from caller-supplied `springPrecipMm` (default 0) and a free boolean `inhibitorUsed`. The state/weather-derived helpers exist but have no production caller, so an agent can avoid the wet-spring loss for free.

**Evidence (source-verified).**
- `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` (line 398) reads `input.form`, `input.inhibitorUsed`, `input.springPrecipMm` and passes them into `fallNitrogenAssessment` (`nutrient-recommendations.ts:353`) → `wetSpringRetention` (`nutrient-timing.ts:35`).
- `registry-work-orders.ts:1845–1863` passes `inhibitorUsed` / `springPrecipMm` from the caller and persists `nitrogenRetentionFactor: fallNitrogen.retentionFactor` into `effectData` (line 1882), which `nitrogenRetentionForApplication` multiplies into the settled N.
- `nutrient-timing.ts#wetSpringRetentionFromHistory` (line 91), `#ureaIncorporationEfficacyFromHistory` (line 106) and `#precipMmBeforeDay` (line 65) have no production callers (only their own definitions).
- `inhibitorUsed` has no cost anywhere in `src/`.

**Fix.** Derive the retention inputs from persisted state in `createFertilizerWorkOrder`/`applyFertilizerWorkOrder`: use the field's persisted precipitation history (`precipMmBeforeDay` on the weather history) instead of caller `springPrecipMm`, and treat `inhibitorUsed` as a purchased input (charge an inventory/cash cost or require a matching lot) rather than a free caller boolean.

**Regression scenarios.**
- *Positive:* on a fixed seed with wet spring history, a fall-applied N order must retain less N than a dry-seed run with the same args, independent of any `springPrecipMm` argument.
- *Negative:* a caller passing `springPrecipMm: 0` when the field's history is wet must not raise the settled retention factor; passing `inhibitorUsed: true` without a matching purchase/cost must not grant the 10-point credit.

---

## F-N6 (Medium) — Spreader uniformity actual rate is recorded but not settled

**Claim.** `spreaderUniformityOutcome` computes a metered `actualRateLbPerAcre` (e.g. 62% uniformity when worn) and the booking returns it as `actualRateLbPerAcre` + an audit note, but settlement still passes the planned `rateLbPerAcre` to `fertilizerNutrientApplication`. A worn spreader therefore delivers the full planned N.

**Evidence (source-verified).**
- `src/farmbench/engine/nutrient-timing.ts#spreaderUniformityOutcome` (line ~348) and the booking result (`registry-work-orders.ts:1620–1640`, `:1960–1970`).
- `crop-operations.ts:573` and `spatial-nutrients-spray-health.ts:555` both read `effectData.rateLbPerAcre`; `actualRateLbPerAcre` is never persisted on the work order.
- `lat.md/nutrient-herd-detail.md` says the worn spreader "cannot silently deliver the plan".

**Fix.** Persist the metered rate (or `uniformityFactor`) on `WorkOrderEffectData` under `fertilize_soil` and apply `rateLbPerAcre × uniformityFactor` in both settlement paths (or, if the intended semantics is advisory-only, update the `lat.md` claim and the booking description).

**Regression scenarios.**
- *Positive:* with a worn spreader (machine condition bucket), the completed order must deliver `planned × uniformityFactor` N to the soil and the audit note must match the settled amount.
- *Negative:* a well-calibrated spreader (factor 0.95–1.0) must deliver the planned rate within the published tolerance; an uncalibrated spreader must not silently deliver 100% of the plan.

---

## F-N7 (Medium) — Top-dress cutoff and fall-N window are hidden until rejection

**Claim.** No read tool or observation discloses the top-dress cutoff stages or the fall anhydrous window; the agent discovers the window only by receiving `TOP_DRESS_CUTOFF` / `FALL_N_GATED`. There is also no N-specific field alert (the `nutrient:status` alert is gated on erosion/P/K, not N sufficiency).

**Evidence (source-verified).**
- The cutoff table is a private `TOP_DRESS_CUTOFF_BY_CROP` in `nutrient-timing.ts:269`; `FALL_ANHYDROUS_MAX_SOIL_TEMP_C` is `nutrient-timing.ts:18`; neither is exposed in `get_nutrient_status` (`observability.ts:2726–2812`), `get_field_status`, or `fieldDecisionProjection` (`observe-alerts.ts:3979`).
- `observe-alerts.ts:1497–1508` gates the nutrient alert on `erosionLossKgHa > 0 || soil.phosphorusKgHa > 12 || soil.potassiumKgHa > 90` — no N sufficiency term.

**Fix.**
- Export a read-only `topDressCutoffStages`/`fallNitrogenWindow` projection from `nutrient-timing.ts` and add it to `get_nutrient_status` (and `fieldDecisionProjection.nutrientAdvice`) with `enablingTool: fertilise_field`.
- Add a low-severity N alert when `nitrogenSufficiencyBand` is below target (reusing `nutrientSufficiencyBand`), emitting `nutrient:status` with `enablingTool: get_nutrient_status`.

**Regression scenarios.**
- *Positive:* at corn `flowering`, `get_nutrient_status` reports `topDressCutoff` / `topDressAllowed: false` before the agent books; a low-N field produces a `nutrient:status` alert.
- *Negative:* at corn `V4`, `topDressAllowed` is true and no false N alert fires on a sufficiency ≥ 0.9 field.

---

## F-N8 (Low) — `NO_CAPABLE_EQUIPMENT` leaves a proposed order and names the wrong enabling tool

**Claim.** When no delivered, serviceable machine can perform the work, `bindRunnableCropWorkOrder` returns `NO_CAPABLE_EQUIPMENT` with the proposed work order still in `state.workOrders` (it reserves inventory), and the activation view's `enablingTool` is `activate_work_order`, which cannot fix missing equipment.

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-zones.ts:497–507`: returns `view({ state, code: 'NO_CAPABLE_EQUIPMENT', ... }, 'activate_work_order')`; `state` is the state already containing the created order.
- `src/farmbench/tools/registry-work-orders.ts:1886` calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })`; the refusal path does not drop the order (contrast the `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT`/`CROP_SCOPE_MISMATCH` cleanup at `:2934–2960` which is only reached when a caller supplied both ids).
- Reserving inventory on a refused booking can make a later `INSUFFICIENT_INVENTORY` confusing.

**Fix.** In `bindRunnableCropWorkOrder`, when no capable machine exists, return `state` with the proposal removed (or drop it in `createFertilizerWorkOrder` when `booked.code === 'NO_CAPABLE_EQUIPMENT'`), and set `enablingTool` to `buy_machine` / `hire_contractor` depending on fleet state. Update the `fertilise_field` description to match `requireRunnable` auto-binding.

**Regression scenarios.**
- *Positive:* with no machine in the fleet, `fertilise_field` returns `NO_CAPABLE_EQUIPMENT` and `state.workOrders` contains no new order; inventory is unchanged.
- *Negative:* a fleet with a free qualified machine auto-binds and returns `OK` with `workOrderStatus: active`.

---

## F-N9 (Low) — Doc drift for `acidificationPhDelta` location

**Claim.** `lat.md/crops.md` states synthetic-N pH drift delegates to `acidificationPhDelta` "inside `applyFieldOperationCompletion`". The call is actually in `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:582–594`); `applyFieldOperationCompletion` does not call it.

**Fix.** Update the `lat.md/crops.md` sentence to name `[[src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder]]` (and, once F-N3 is fixed, the shared zoned helper).

**Regression scenarios.**
- *Positive:* `lat check` passes after the link is corrected; the cited symbol has a live call site.
- *Negative:* no remaining doc reference points at `applyFieldOperationCompletion` for pH drift.

---

## Resolved / confirmed-not-a-finding notes

- **Whole-field path inventory consumption** uses `rate × order.acres` and posts the expense once (`crop-operations.ts:798`, `:598`). Correct.
- **F-I2 (rate ceiling)** is enforced: `RATE_ABOVE_MAX` at `registry-work-orders.ts:1528` (`FERTILIZER_MAX_RATE_LB_PER_ACRE`).
- **F-I3 (split/incorporation retention)** is live at completion on both paths via `nitrogenRetentionEfficacyForOrder` (`crop-operations.ts:470`).
- **Caller price keys** are read-only ignored and echoed; no caller price reaches `placeInputOrder`.
- **Duplicate application** is allowed across rounds (a real agronomic risk) but is not an error; identical calls with the same `callId` replay via the dispatcher idempotency cache (`dispatcher.ts:939`).
- **`consumeSpray`** carries the same 1-acre fallback (`crop-zone-commit.ts:2162`); noted as an out-of-scope sibling of F-N1.

---

## Implementation status (2027-01-01)

Implemented and verified against the current tree. Verification: `tests/unit/entity-readiness/inputs-nitrogen-fertilizer.test.ts` (16 tests, all pass) plus the existing nutrient suites; details in [verification.md](verification.md).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-N1 | Critical | **Already fixed in HEAD — verified** | `src/farmbench/engine/crop-zone-commit.ts#settleZonedFertilizer` (replaces `consumeFertilizer`) now derives `zoneAcres` from `field.zones` / `order.zones`, never a constant 1 | `inputs-nitrogen-fertilizer.test.ts` "F-N1: a zoned whole-field pass consumes the full zone-acre quantity" (6,000 lb − 5,920 lb = 80 lb) and "zone-targeted pass consumes only the targeted zone quantity" (6,000 − 2,960 = 3,040 lb) |
| F-N2 | High | **Implemented and verified** | `crop-zone-commit.ts#applyZoneDECommit` `case 'fertilize'` → `settleZonedFertilizer`: consumes the zone's inventory and posts `debit fertilizer / credit inventory` once per `(order, zone)` via `onceKey` `fertilizer:<orderId>:<zoneId>` and `withPostingFieldId` | Test "F-N2: zoned completion posts one fertilizer expense per zone and never double-posts": two postings totalling 5,920 lb × 55 c = 325,600 c on both sides; replay posts nothing new and leaves inventory at 80 lb |
| F-N3 | Medium | **Implemented and verified** | pH drift already lived in `spatial-nutrients-spray-health.ts#applyFertilizerToZones` (HEAD). Added the field-level crop effects to the zoned completion: `proteinInputs` (barley N program), `phosphorusStratification`, `markPrescriptionsApplied` on the final zone in `settleZonedFertilizer`, once per order | Tests "F-N3: zoned completion drifts pH, records the protein program and marks prescriptions" (zone pH 6.5 → 6.278, `proteinInputs.passes` length 1, prescription `applied`) and "zoned P2O5 pass stratifies field phosphorus" (0.2 → 0.22) |
| F-N4 | Medium | **Implemented and verified** | `nutrient-timing.ts#FERTILIZER_SHELF_LIFE_DAYS` (240) + `#fertilizerExpiryDayForDelivery`; `input-market.ts#deliverDueInputOrders` stamps `productExpiryDay` on fertilizer lots; `registry-work-orders.ts#createFertilizerWorkOrder` no longer reads the caller `expiredStock` flag (only persisted lot markers); `observe.ts#get_inventory` discloses `expiryDay` / `expired` | Tests "F-N4: expiry is stamped at delivery…", "F-N4: a delivered lot past its stamped expiry blocks, a caller flag does not" (caller `expiredStock: true` → QUEUED; stamped `productExpiryDay: 1` at day 5 → `EXPIRED_PRODUCT`), "F-N4: get_inventory discloses the stamped fertilizer expiry verdict". Updated stale contract in `tests/unit/engine/nutrient-split-timing.test.ts` |
| F-N5 | Medium | **Implemented and verified** | `springPrecipMm` was already derived from seeded weather (`work-order-planning.ts#observedSpringPrecipMm`, HEAD) and the caller hint is echoed in `ignoredArgs`. Added the inhibitor cost: `nutrient-timing.ts#NITROGEN_INHIBITOR_CENTS_PER_ACRE` (1,200 c/ac) posted `debit fertilizer / credit cash` at booking when `inhibitorUsed`, returned as `inhibitorCostCents`; constant registered in `catalog/source-register.ts`, `catalog/provisional.ts`, `catalog/constant-inventory.ts` | Tests "F-N5: spring rain comes from the seeded weather, not the caller hint" (same retention with/without `springPrecipMm: 0`, echoed in `ignoredArgs`) and "F-N5: the inhibitor credit is a bought charge, not a free flag" (48,000 c charge on 40 ac) |
| F-N6 | Medium | **Implemented and verified** | `scheduler/work-orders.ts` `fertilize_soil` effect gains `spreaderUniformityFactor`; `createFertilizerWorkOrder` persists it; `crop-operations.ts#applyFertilizerWorkOrder` and `crop-zone-commit.ts` `case 'fertilize'` scale the delivered rate by it (inventory still consumes the booked quantity) | Test "F-N6: a worn spreader factor is persisted and scales the settled N" (factor 0.67 on the work order; settled N delta ratio 0.67 vs a calibrated pass) |
| F-N7 | Medium | **Implemented and verified** | `nutrient-timing.ts#nitrogenApplicationWindows` (cutoff stages, `topDressAllowed`, `fallAnhydrousEarliestDay`, `fallAnhydrousMaxSoilTempC`) + `FALL_ANHYDROUS_EARLIEST_DAY`; exposed in `observability.ts#getNutrientStatus` and `observe-alerts.ts#fieldDecisionProjection` `nutrientAdvice`; new low-severity `nutrient:status:nitrogen:<field>` alert in `environmentalReadinessAlerts` for a deficient standing crop | Tests "F-N7: the top-dress cutoff and fall anhydrous window are published", "F-N7: get_nutrient_status publishes the application windows" (dispatcher), "F-N7: a deficient standing crop raises a nitrogen alert", "F-N7: a well-supplied field raises no nitrogen alert" |
| F-N8 | Low | **Implemented and verified** | Capability refusal in `registry-work-orders.ts#activateCropWorkOrderCore` now drops the proposal and names a tool that can fix it: `buy_machine` on an empty fleet, `hire_contractor` otherwise; the reachable fertilize path (`bindRunnableCropWorkOrder`) queues with `noCapableEquipment: true` and `enablingTool: 'buy_machine'`. `registry/field-work.ts` `fertilise_field` description updated | Test "F-N8: a fleet with no spreader queues the order and names buy_machine" (no `activate_work_order` hint) |
| F-N9 | Low | **Implemented and verified** | `lat.md/crops.md` pH-drift sentence now points at `crop-operations.ts#applyFertilizerWorkOrder` and `spatial-nutrients-spray-health.ts#applyFertilizerToZones`; `lat.md/nutrient-herd-detail.md` documents the windows read, the spreader factor settlement, the delivery expiry stamp and the inhibitor charge | `lat check` reports no error on the changed lines (remaining repo-wide lat errors are pre-existing shared-tree drift in other sections) |

### Intentional behaviour changes

- Zoned fertilizer completion now posts a `fertilizer` expense and a matching `inventory` credit (the income statement and balance sheet agree on the default path).
- Fertilizer lots now carry a 240-day shelf-life `productExpiryDay` stamped at delivery; a lot delivered early enough in the year can expire and block booking with `EXPIRED_PRODUCT`. Caller `expiredStock` / `expiredOverride` / `expiryDay` are ignored and echoed.
- `inhibitorUsed: true` now charges 1,200 c per treated acre (`fertilizer` debit, `cash` credit).
- A worn spreader (uniformity 62%) now settles 0.67 × the planned N instead of the full plan.
- `get_nutrient_status` and the field observation publish `applicationWindows`; a standing crop with a deficient N profile raises a low-severity `nutrient:status:nitrogen:<field>` alert.
- `lat.md/crops.md` corrected the `acidificationPhDelta` call-site location, and `lat.md/nutrient-herd-detail.md` describes the new settlement.
