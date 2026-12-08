# Verification - custom hauling

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.hauling = 700`, `PEAK_WEEK.hauling = 31`, `BASE_POOL_CREW_DAYS.hauling = 60`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: `RECORDED_ONLY_CONTRACTOR_SERVICES` (line 618), `effectKind: 'recorded_only'` (641), `nextEnablingTool: 'haul_load'` (684), contractor haul branch (785), single ledger posting (~1085).
- `haul_load` is the real elevator path (requires a same-day `schedule_delivery`, settles realized market price per `lat.md/tool-plumbing.md`).

## Not verified

- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).

## Enhancement pass

Re-read against current source (read/grep only; no bash, no lat CLI, no dispatcher probe). All claims below are **source-verified**.

### What was re-verified

- Published terms: `contractor-capacity.ts:60-102` - `hauling` base 700c, peak week 31, pool 60; ceiling `2.5x` = 1750c (`commercial-helpers.ts:13`, `16-29`); cancellation 25%. Confirmed.
- Display label: "Custom hauling" (`contractor-capacity.ts:45-57`; duplicated at `machinery.ts:422-432`) - the README's "Custom grain haul" is corrected.
- Recorded-only set: `hire-contractor.ts:60-64` (`baling`, `hauling`, `trucking`); `recordedOnly` at `618`; `effectKind: recorded_only` persisted on the booking at `641`; `nextEnablingTool: 'haul_load'` at `684` (booked) and `1164` (immediate). Confirmed.
- No grain movement: the immediate branch only reads the lot for validation (`786-829`); `next` is mutated only by harvest/spray/tiling/till (`851-1084`); the Night path returns state for recorded-only (`coop-system.ts:818-826`); the settlement notice says recorded only (`1267`). Confirmed.
- Real elevator path: `haul_load` requires a same-day delivery booking, hauls grain into buyer storage and charges freight (`logistics.ts:939-944`, `946-1019`). Confirmed.
- Horizon: **8 weeks** (`hire-contractor.ts:493`; `contractor-capacity.ts:415-417`; `machinery.ts:653`, `1927`). Corrected.
- Settlement: one contractor posting in both paths (`hire-contractor.ts:1085-1097`; `coop-system.ts:1235-1247`). Confirmed.
- Cancellation: `machinery.ts:1952-2003` -> `settleBookingForfeiture` 25% and `-3` (`coop-system.ts:578-636`). Confirmed.

### New issue

- NEW-01 (Low): immediate recorded-only haul returns `hauledLotId`/`hauledBushels`/`dest` although no grain moves (`hire-contractor.ts:1166-1174`); the fields should be renamed or accompanied by `grainMoved: false`.

### What could not be re-verified

- Runtime dispatch and end-to-end execution.
- Any economic outcome (no seeded run), including whether the recorded-only service is ever rational to buy.
- Economic magnitude of the shared capacity-hint issue (NEW-02 in `custom-combine-harvest`).

### Queries used

- grep: `publishedCustomJobOffers|Custom grain haul|haul_load`, `contractorSource|seeded_regional_market|npc_arena`, `cancellationPenaltyCents|contractorCancellationPenaltyCents`, `contractorScore`.
- read: `contractor-capacity.ts` (full), `hire-contractor.ts` (full), `logistics.ts:900-1020`, `coop-system.ts:555-890`, `1180-1278`, `machinery.ts:400-510`, `1880-2016`, `observe-views.ts:3700-3830`, `lat.md/machinery-labor.md`.

### Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all enhancement claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 relied on |
