# Stage 6 — Observation and alerts

**Verdict: Partially functional** (the amendment drawer, alerts and inventory
read are live; the accepted window and an empty-inventory → `order_input` hint
are not disclosed anywhere; profile cost disagrees with the live quote).

## Scope

Verify the status/scouting tools and `buildObservation` disclose inventory, rate,
window and the next enabling tool; a hidden expiry or empty inventory is agent
friction.

## Evidence matrix

| Disclosure | Source | Present | Evidence class |
|---|---|---|---|
| Amendment records / duration / remaining days | `observe-alerts.ts#fieldDecisionProjection` (L4093) → `observe.ts` `FieldObservation.amendmentProfile` (L1570) | yes: `records[]` with `durationDays`, `elapsedDays`, `remainingDays`, `active`, optional penalty; `slotsUsed/slotsCap`; aggregated `uptakeFactor/waterFactor/nitrogenCreditKgHa`; `profiles[]` | source-verified |
| Expiry alert | `soil-amendments.ts#amendmentAlerts` (L388) → `observe-views.ts` L7642 | yes: `low` severity when `remaining <= 30` days, `enablingTool: apply_soil_amendment` | source-verified |
| Over-application alert | same | yes: `medium` severity when the record carries `overApplicationPenaltyCents`, `enablingTool: apply_soil_amendment` | source-verified |
| Status tool | `get_amendment_status` (`*`, read-only) | yes: field records, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa` | source-verified |
| Inventory disclosure | `get_inventory` (`*`, read-only) | yes: all lots incl. `biochar` acre lots | source-verified |
| Price disclosure | `get_input_market` (`*`) | yes: per-product quote, supplier, ETA, bulk tiers | source-verified |
| Application window disclosure | searched all observation views and tools for `AMENDMENT_OUT_OF_WINDOW_STAGES` | **no** — the stage list is only read inside `amendmentApplicationInWindow` (B-8) | source-verified |
| Next enabling tool for empty inventory | searched observation for biochar/amendment enabling hints | **no** — no `order_input` hint attached to a field whose acceptance is blocked by inventory or by an empty lot (B-8) | source-verified |
| Cost disclosure vs charge | `amendProfile.profiles[].costCentsPerAcre` (profile 9800) vs `get_input_market`/charge (catalog, discounts) | **divergent authority** (B-6) | source-verified |
| Expired-state disclosure | `amendmentProfile.records[].active`, `remainingDays` | yes while the record is retained; after expiry the row still shows `active:false`, but the cap still counts it (B-5) | source-verified |

## Full trace

1. **`buildObservation`** → `buildObservationTail` → `v6ObservationViews` →
   `fieldDecisionProjection(...).amendmentProfile` (observe-alerts L4093). Each
   field carries the drawer slice: catalog profiles with duration, per-record
   remaining days, caps, aggregated multipliers.
2. **`observe-views.ts` L7642** spreads `soilAmendmentAlerts(state)` into the
   observation alert list: expiry in the final 30 days and over-application
   events, each with `enablingTool: 'apply_soil_amendment'`.
3. **`get_amendment_status`** re-derives the same multipliers/slice for one
   field and returns the raw records; `ignoredArgs` echoes declared keys the
   handler does not read (`fromDay`, `toDay`, `limit`, `yearIndex`, `zoneId` and
   the soil/weather groups).
4. **`get_inventory`** exposes every inventory lot, including delivered
   `biochar` acre units at book value.
5. **`get_input_market`** exposes the state-derived quote and bulk tiers.
6. **Missing disclosures:** nothing exposes
   `AMENDMENT_OUT_OF_WINDOW_STAGES` / `amendmentApplicationInWindow` for the
   field; nothing maps an empty `biochar` inventory to `order_input`. The
   agent can discover the window only by a refused call — which becomes a
   `HARNESS_ERROR` (B-1).

## Gate result

- **Inventory disclosed**: yes (`get_inventory`).
- **Rate/effect disclosed**: yes (`amendmentProfile`, `get_amendment_status`).
- **Window disclosed**: no (B-8).
- **Next enabling tool**: partial — only for expiry/over-application; missing
  for the empty-inventory case (B-8).
- **Hidden expiry**: not hidden (remaining days + 30-day warning), but the cap
  collision after expiry is hidden (B-5).
