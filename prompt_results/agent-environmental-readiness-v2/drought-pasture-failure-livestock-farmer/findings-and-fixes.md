# Findings and fixes

Re-derived on 2026-12-28 for `prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md`.

Evidence classes: `source-verified` (code/lat.md reads) and `runtime-probed` (fixed-seed engine/tool probes; see [verification.md](verification.md)).

## F1 — High — `severe_drought` is inert

- **Where:** `src/farmbench/engine/events.ts#droughtActiveForState`, `src/farmbench/engine/water-rights.ts#droughtSeverityForState`, `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`.
- **What:** the catalog defines `severe_drought` (annual 0.10, 40 ticks, affected systems include `livestock`) and the event system rolls it, but only the id `'drought'` is consulted. A `severe_drought` event raises no water demand, produces no pasture withering, has severity 0, and is not claimable for forage aid.
- **Evidence:** probe 4 — with `severe_drought` active at day 120, `droughtActiveForState` = false, `droughtSeverityForState` = 0, `FORAGE_DISASTER_EVENTS.includes('severe_drought')` = false.
- **Fix:** add one shared drought-id authority, e.g.
  ```ts
  export const DROUGHT_EVENT_IDS = ['drought', 'severe_drought'] as const;
  export function isDroughtEventId(id: string): boolean {
    return (DROUGHT_EVENT_IDS as readonly string[]).includes(id);
  }
  ```
  - `events.ts#droughtActiveForState`: `state.events.some((e) => isDroughtEventId(e.eventId) && e.startTick <= clock.ticks && clock.ticks < e.expiresAtTick) || regime === 'drought'`.
  - `water-rights.ts#droughtSeverityForState`: pick the active drought event with max `eventSeverityMagnitude`, and give a climate-drought regime a nonzero floor.
  - `disaster-aid.ts#FORAGE_DISASTER_EVENTS`: add `'severe_drought'`.
- **Test:** new unit test asserting both ids set the flag and severity; `droughtActiveForState` true for an active `severe_drought`.

## F2 — Medium — `get_herd_status` drought factor is regime-only

- **Where:** `src/farmbench/tools/registry/foundation.ts` `get_herd_status` (droughtForageFactor line ~729).
- **What:** `droughtForageFactor(state.climate?.regime?.kind === 'drought')`. Under an event-declared drought the status card returns `1` while `get_observation` returns `0.1` and the tick actually withers pasture.
- **Evidence:** probe 3 — event-only drought: `get_herd_status` = 1, `get_observation` = 0.1.
- **Fix:** replace the argument with `droughtActiveForState(state, state.clock)`; move it next to the herd's `water` readouts.

## F3 — Medium — drought water need omitted from readouts and the stock-water notice

- **Where:**
  - `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (`waterNeedL = herd.head * animal.daily_water_l_per_head / 4`, line ~405) — drives the `STOCK_WATER_FROZEN` / `WATER_SYSTEM_FAILED` notice.
  - `src/farmbench/tools/registry/foundation.ts` `get_herd_status` `reserveQualityReport({ dailyWaterL: animal?.daily_water_l_per_head ?? 0 })`.
  - `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (`RESERVE_REPORT_INPUT`, `waterShare`/`thirstTier` at ~line 5128).
- **What:** the tick multiplies water need by 1.5 under drought, but these readouts do not, so `waterDaysRemaining` is overstated by 50%, `thirstTier` is too optimistic, and the frozen-water notice fires late.
- **Evidence:** probe 1 — drought water draw is 1.5x wet draw in the tick; readouts use the base daily need.
- **Fix:** add `dailyWaterNeedLPerHead(animal, drought)` and use it in all three call sites. Add an explicit `droughtWaterNeedMultiplier: 1 | 1.5` to observation herd nutrition and to `get_herd_status` so the agent can see when the multiplier is active.

## F4 — Medium — the `drought-pasture-failure` counterfactual is a static soil patch

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `soilLens('drought-pasture-failure-livestock-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['watered','pasture-failed'])` (~line 920); `FERTILE`/`DEPLETED` (~line 751); `evaluateEnvironmentalLenses`.
- **What:** the patch sets only soil N/P/K/OM (never `waterMm`), and the counterfactual computes NAV on the opening state without a drought event, herd or 365-day run. No scripted driver in `lifecycle-drivers.ts` uses this lens. The careless-vs-prepared profit claim is therefore unproven by the lens lane.
- **Fix:** introduce a drought-specific transform that arms a `drought` event and sets herd feed/water reserves and paddock forage per arm; evaluate over a 365-day horizon with the scripted driver and real chores (water fill / feed / aid). At minimum add `waterMm` so the seam label matches the patch.

## F5 — Low — field pasture grows outside the growing season

- **Where:** `src/farmbench/engine/livestock.ts#createLivestockSystem` field pasture block (~line 465–490).
- **What:** field `forageKgHa` grows at a coarse stage (0.4x on days 260–365) and never checks `isPastureGrowingSeason`; paddock growth correctly stops at day 245. Two pasture authorities disagree in Nov–Feb.
- **Fix:** gate the field block on `isPastureGrowingSeason(clock.day)` (or reuse `paddockGrowthKgHa` / `pastureGrowthKgHa` with the same calendar) so both stop at day 245.

## F6 — Low — aid prerequisite deadline is not surfaced at drought onset

- **Where:** `src/farmbench/engine/events.ts#stagedEventNotices`; `src/farmbench/tools/registry/disaster-aid.ts#disasterProgramPrerequisites`.
- **What:** forage aid requires a filed acreage report and active crop insurance, and insurance sales closing is day 15. A drought later in the year is unclaimable without early insurance. The prerequisite is reported at claim time (good) but not in the drought watch notice.
- **Fix:** add the aid prerequisite hint (`file_acreage_report`, `enroll_insurance`) to the drought `EVENT_WATCH`/`EVENT_WARNING` notice or the `get_events_summary` row; document the day-15 closing in the drought notice path.

## Notes

- Prior report contents were overwritten; this run re-derives findings from the current tree.
- Only the report markdown files were modified; `src/`, tests, catalogs, config and `lat.md/` were untouched; no `prior/` or `probes/` directory exists in this report folder.

## Implementation status

All findings were implemented on 2026-12-30; targeted test evidence is the new
`tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` file unless
noted.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 `severe_drought` inert | High | Implemented and verified | `src/farmbench/engine/events.ts#DROUGHT_EVENT_IDS`, `#isDroughtEventId`, `#isDroughtEventActive`, `#droughtActiveForState`; `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (max active drought + regime floor); `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` (`severe_drought`); `src/farmbench/engine/forage.ts` reuses `droughtActiveForState` | `severe_drought is a live drought authority across mechanics and aid` (pass): active flag, severity > 0, aid event coverage |
| F2 `get_herd_status` regime-only drought factor | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts` `get_herd_status` → `droughtForageFactor(droughtActiveForState(state, state.clock))` | `get_herd_status publishes drought factor and 1.5x water multiplier` (pass): factor `0.1` under event-only `severe_drought` |
| F3 drought water need omitted from readouts/notice | Medium | Implemented and verified | `src/farmbench/engine/livestock-reserves.ts#dailyWaterNeedLPerHead`; used by `livestock-tick.ts#herdHasTickReserves`, `foundation.ts` `get_herd_status` reserve report, `observe-alerts.ts#herdDecisionProjection` (`waterDaysRemaining`, `waterShare`, `thirstTier`); `droughtWaterNeedMultiplier` published in `get_herd_status` and observation nutrition | `get_herd_status publishes drought factor and 1.5x water multiplier`, `drought water need scales readouts and reserve alerts` (pass) |
| F4 drought counterfactual is a static soil patch | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#droughtPastureLens` replaces the soil patch: arms a `drought` event, prepares herd health/reserves vs empty, standing pasture vs bare; seam updated to `herd reserves/health + pasture forage (drought armed)`. `src/farmbench/runner/scenario-library.ts#DROUGHT_PASTURE_SEASON_DAYS` / `#runDroughtPastureSeasonCounterfactual` runs the lens over a full 365-day season | `drought counterfactual lens arms a drought and varies herd/pasture` (pass): seam, drought armed, prepared > neglected, 365-day lane constant |
| F5 field pasture grows outside growing season | Low | Implemented and verified | `src/farmbench/engine/livestock.ts#createLivestockSystem`: field growth block gated on `isPastureGrowingSeason(context.completedClock.day)` | `field pasture stops growing outside the Mar–Oct season` (pass): grows day 109, frozen day 300 |
| F6 aid prerequisite deadline not surfaced at drought onset | Low | Implemented and verified | `src/farmbench/engine/events.ts#droughtAidPrerequisiteHint` used by `#stagedEventNotices`: drought watch/warning message appends `file_acreage_report + enroll_insurance` before the day-15 closing | `severe_drought is a live drought authority across mechanics and aid` (pass): hint names both prerequisites for drought, empty for frost |
| S5-3 `reserveAlerts` had no water-cover alert | Low | Implemented and verified | `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`: emits `reserve:water:<id>` with drought-adjusted demand, `manage_water` and `action: 'fill'` | `drought water need scales readouts and reserve alerts` (pass) |

### Reference-artifact note

The drought lens transform is intentionally replaced (F4), so the committed
`docs/reference/scripted-year-baseline.json` hashes/delta for
`drought-pasture-failure-livestock-farmer` are now stale. Per operator
instructions, golden/reference hashes were **not** regenerated; a fresh replay
belongs to the reference-capture step. No test or schema was weakened.
