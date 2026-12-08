# Verification - custom combine harvest

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `CONTRACTOR_SERVICE_IDS` (9 services), `BASE_RATE_CENTS.combine_harvest = 3500`, `PEAK_WEEK = 30`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 24`, `CONTRACTOR_CANCELLATION_PCT = 0.25`, and the quote/booking helpers (`contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct`, `contractorQuotedRateCents`, `nextWeekWithCapacity`, `contractorWeekQuote`, `bookContractor`, `contractorAdjustedRemainingPct`, `cancellationPenaltyCents`).
- `bookContractor` caps available crew-days at the physical free pool so standing cannot create capacity.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: `CROP_NOT_MATURE` gate (line ~832), header selection (line ~854 onward), `WO-CONTRACTOR-HARVEST` (949), `applyCropWorkOrderCompletion` (970), `postLedgerEntry` (1085), contractor order with `machineId: 'CONTRACTOR'`.

## Not verified

- Runtime dispatch and the exact reputation deltas (+2/-3) in the handler.
- Whether a `RangeError` is thrown for `CONTRACTOR_UNAVAILABLE` at the tool boundary (CT-N1).
- The two work-order id forms (CT-N2).
- Any economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-read against current source (read/grep only; no bash, no lat CLI, no dispatcher probe). All claims below are **source-verified**; nothing was added as committed-artifact or runtime-probed.

### What was re-verified

- Constants and labels: `contractor-capacity.ts:32-102` - 9 service ids, `combine_harvest` 3500c base, peak week 30, spread 3, pool 24, cancellation 0.25. Confirmed.
- Rate curve: `commercial-helpers.ts:16-29` - `base x (1 + 1.5 x booked^2)`, rounded up to a whole 10c and capped at `2.5x` base (8750c). Confirmed.
- Reputation factor: `contractor-capacity.ts:499-514` - `0.8 + score/250` applied to capacity only; `bookContractor` then caps at the physical pool (`385-395`). Confirmed.
- Booking horizon: **8 weeks**, not 9 - `bookContractor` builds 8 candidate quotes (`contractor-capacity.ts:415-417`), `hire_contractor` rejects `startWeek > currentWeek + 7` (`hire-contractor.ts:493-528`), `nextAvailableWeekForService` loops `offset < 8` (`hire-contractor.ts:171`), and both market read tools publish 8 weeks (`machinery.ts:653`, `1927`). Corrected in the README.
- Hire handler: maturity gate `hire-contractor.ts:830-844`; header selection/fallback `860-947`; synthetic `WO-CONTRACTOR-HARVEST` `948-969`; `applyCropWorkOrderCompletion` `970-977`; single ledger posting `1085-1097`; `+2` standing `1136-1150`. Confirmed.
- Cancellation: `cancel_contractor_booking` (`machinery.ts:1952-2003`) calls `settleBookingForfeiture` (`coop-system.ts:578-636`) - 25% of the locked cost, `-3` standing, booking removed; unaffordable forfeiture posts no cash entry. Confirmed.
- Night settlement: `settleDueContractorBookings` (`coop-system.ts:962-1278`) charges the locked cost once, applies `+2` standing once, defers immature harvests, and forfeits after the deferral cap. Confirmed.
- Observation: contractor bookings publish service/field/week/crew-days/locked cost/recordedOnly/next enabling tool, and `contractorScore` with band (`observe-views.ts:3711-3784`, `3974-3975`). Confirmed.
- Discovery: `get_contractor_market` and `get_machinery_status` share `contractorMarketView` (`machinery.ts:455-505`); `get_shared_market` publishes `contractorSource` `npc_arena`/`seeded_regional_market` (`foundation.ts:878-960`). Confirmed.

### Original open items, resolved or re-scoped

- CT-N1: resolved - no tool-layer throw; `RangeError('CONTRACTOR_UNAVAILABLE')` only in `contractorRate` at 0% remaining (`commercial-helpers.ts:20-22`), guarded by `contractorWeekQuote` and `tilingRatePerAcre`.
- CT-N2: resolved - the synthetic order id is ephemeral (`hire-contractor.ts:948-970`), the persisted order id is `${allocateWorkOrderId(...)}-C` (`1101-1105`, `1145`).
- Exact reputation deltas: source-verified (`+2` at `hire-contractor.ts:1136-1150` and `coop-system.ts:1248-1275`; `-3` at `coop-system.ts:605-634`). Runtime dispatch remains unprobed.

### What could not be re-verified

- Runtime dispatch and end-to-end execution of the booked path.
- Any economic outcome (no seeded run). The new settlement-parity gap NEW-01 is proven mechanically in source but its economic magnitude needs a seeded run.
- The filesystem I/O errors noted originally were not re-encountered in this pass.

### Queries used

- grep: `publishedCustomJobOffers|Custom grain haul|haul_load`, `contractorSource|seeded_regional_market|npc_arena`, `settleDueContractorBookings`, `contractorScore`, `cancellationPenaltyCents|contractorCancellationPenaltyCents`, `grainHandling` (in `crop-completion.ts`).
- read: `contractor-capacity.ts` (full), `hire-contractor.ts` (full), `commercial-helpers.ts`, `coop-system.ts:555-1278`, `labor-system.ts:400-525`, `machinery.ts:400-510`, `620-700`, `1880-2016`, `crop-completion.ts:590-710`, `1655-1770`, `crop-completion-harvest.ts:350-900`, `observe-views.ts:3700-3830`, `lat.md/machinery-labor.md`.

### Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all enhancement claims (constants, horizon, handler anchors, settlement, cancellation, observation) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 relied on |
