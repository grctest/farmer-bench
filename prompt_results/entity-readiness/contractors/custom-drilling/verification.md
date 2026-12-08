# Verification - custom drilling

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.drill = 2800`, `PEAK_WEEK.drill = 6`, `BASE_POOL_CREW_DAYS.drill = 20`.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: drill -> `plant_field` enabling map (257) and `ENABLING_TOOL_REQUIRED` (264-267), single ledger posting (~1085).

## Not verified

- Whether `plant_field` validates the returned booking id (PL-N1).
- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).

## Enhancement pass

Re-read against current source (read/grep only; no bash, no lat CLI, no dispatcher probe). All claims below are **source-verified**.

### What was re-verified

- Published terms: `contractor-capacity.ts:60-102` - `drill` base 2800c, peak week 6, pool 20; ceiling `2.5x` = 7000c (`commercial-helpers.ts:13`, `16-29`); cancellation 25% (`contractor-capacity.ts:102`). Confirmed.
- Enabling rejection: `hire-contractor.ts:254-276` - immediate `drill`/`plant` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` (corrected from the cited `256-285`).
- Enabling action: `registry-work-order-planting.ts:1515-1518` requires seed inventory when a catalog is present; cold soil blocks only at zero predicted germination (`1333-1372`); frost risk is a hard gate (`1443-1467`). Confirmed, so seed and soil gates stay with `plant_field`.
- Booking hand-off (PL-N1): `contractorBookingForPlanting` (`registry-work-order-planting.ts:196-284`, called at `685`) validates booking kind/service/field/window/reuse and written terms; the id is persisted (`1329-1331`) and Night matches the exact order (`coop-system.ts:788-799`). Resolved positively.
- Booking horizon: **8 weeks**, not 9 - `hire-contractor.ts:493`, `171`; `contractor-capacity.ts:415-417`; `machinery.ts:653`, `1927`. Corrected.
- Ledger: one contractor posting at `hire-contractor.ts:1085-1097` (immediate) and `coop-system.ts:1235-1247` (booked). Confirmed.
- Reputation deltas: `+2` at `hire-contractor.ts:1136-1150` and `coop-system.ts:1248-1275`; `-3` at `coop-system.ts:605-634`. Source-verified (runtime unprobed).
- Distinction from `plant`: separate service ids, labels and pools; both map to the `plant` operation (`hire-contractor.ts:773-784`; `contractor-capacity.ts:20-99`). Confirmed.

### What could not be re-verified

- Runtime dispatch and end-to-end execution.
- Any economic outcome (no seeded run).
- Economic magnitude of the shared capacity-hint issue (NEW-02 in `custom-combine-harvest`).

### Queries used

- grep: `contractorSource|seeded_regional_market|npc_arena`, `contractorScore`, `cancellationPenaltyCents|contractorCancellationPenaltyCents`, `haul_load`, `publishedCustomJobOffers|Custom grain haul`.
- read: `contractor-capacity.ts` (full), `hire-contractor.ts` (full), `commercial-helpers.ts`, `machinery.ts:400-510`, `620-700`, `1950-2016`, `registry-work-order-planting.ts:100-300`, `300-700`, `700-1520`, `coop-system.ts:555-890`, `observe-views.ts:3700-3830`, `lat.md/machinery-labor.md`.

### Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all enhancement claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 relied on |
