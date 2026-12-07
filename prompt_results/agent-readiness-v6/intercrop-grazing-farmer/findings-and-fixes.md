# Findings and fixes

Ranked by severity. Evidence is source-verified unless labelled otherwise. Runtime is not re-probed.

## Critical

### IC-60-1 - Grazing credits feed and manure on the wrong area basis

- **Severity:** Critical (money mint)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop`
- **Why:** `consumedKgHa = min(available - 800, 25 * head * days)` treats the documented kg/head-day constant as kg/ha/head-day. The value is then multiplied by hectares for `feedReserveKg`, `feedReserveValueCents` and `manureKg` (`337-340`, `349`, `397-408`). On 100 acres with one cow for 30 days, 750 kg/ha becomes 30,352 kg of feed worth 910,560 cents for a 300-cent labor charge. `feedReserveValueCents` is included in NAV (`src/farmbench/engine/scoring.ts:565-573`). This is not a plausible ration and is economically exploitable.
- **Exact fix:** Convert total intake to a per-hectare figure before using it as `consumedKgHa`: `consumedTotalKg = min((available - MIN_COVER_FORAGE_KG_HA) * areaHa, FORAGE_KG_PER_HEAD_DAY * head * days)`; `consumedKgHa = consumedTotalKg / areaHa`. Use `consumedTotalKg` for feed/manure credits and price labor from total kg or owner hours, not `consumedKgHa * 0.4`. Keep the residual floor in kg/ha.
- **Positive regression:** 100-acre field, 1 cow, 30 days, 2,400 kg/ha: feed credited is 750 kg total (not 30,352), manure is derived from the same total, and NAV rises by at most the nominal value of 750 kg minus labor.
- **Negative regression:** A 1-acre field with the same head-days credits the same total feed as the 100-acre field, while the 100-acre field's standing forage falls by a smaller kg/ha amount; no field can credit more feed than the herd's published daily demand.

## Medium

### IC-60-2 - Cover forage does not regrow during the rest interval

- **Severity:** Medium (partial mechanic / misleading recovery)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#coverPaddockFor`
- **Why:** Rest growth is called with `rainMm: 0` and `nitrogenKgHa: 0` (`243-249`). `paddockGrowthKgHa` returns zero when rain is zero (`src/farmbench/engine/grazing.ts:190-195`), so 21 days of rest advances rest days, parasite decay and ceiling recovery but never restores standing forage. `intercropAlerts` tells the agent to wait for regrowth (`src/farmbench/engine/intercropping.ts:549-555`), which cannot happen.
- **Exact fix:** Feed real weather and soil N into rest growth, or add a Night pass that advances `field.coverGrazingPaddock` with `restPaddockGrowth` using the field's rain and nitrogen; persist the result. Keep the residual/ceiling cap.
- **Positive regression:** After a graze leaves 1,000 kg/ha, 21 rest days with normal rain raise standing forage toward the ceiling and a second graze is possible.
- **Negative regression:** With zero rain or outside the growth season, rest still does not invent forage; the second graze stays refused below the floor.

### IC-60-3 - Companion termination wipes shared cover-stand forage

- **Severity:** Medium (state loss / hidden interaction)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#terminateIntercrop`
- **Why:** Termination unconditionally sets `forageKgHa: 0` (`461-473`). A field can carry both a `cover_mix` crop stand and an intercrop: `grazeCoverCrop` explicitly supports a whole-field `cover_mix` stand (`269-276`), `get_field_status` publishes the cover-mix view (`src/farmbench/engine/observe-views.ts:2044-2060`), and `plantIntercrop` does not reject an existing cover stand. Terminating the companion therefore destroys the cover stand's shared standing forage.
- **Exact fix:** Track companion forage separately from stand forage, or subtract only the companion's share on termination. If the shared `forageKgHa` cannot be split, refuse companion planting when a cover-mix stand exists or refuse termination until the stand is settled.
- **Positive regression:** Field with a cover-mix stand plus companion: terminate the companion; the cover stand's forage remains available for grazing.
- **Negative regression:** Companion-only field: termination still clears companion forage and prevents a second termination.

### IC-60-4 - Intercrop alerts name the wrong enabling tool

- **Severity:** Medium (agent friction / recovery path)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#intercropAlerts`
- **Why:** Every standing companion gets `enablingTool: terminate_intercrop` (`540-546`) even before the 30-day minimum age, when `terminateIntercrop` returns `PRECONDITION_FAILED` (`446-452`). For a cover-mix stand without an intercrop, `terminate_intercrop` returns `ENABLING_TOOL_REQUIRED` pointing at `terminate_crop`/`start_work_order` (`src/farmbench/tools/registry/intercropping.ts:103-123`), while `get_field_status` already says `nextTool: terminate_crop` (`src/farmbench/engine/observe-views.ts:2050`).
- **Exact fix:** Emit the terminate alert only when `coverTerminationReady(field, clock)`; for a cover-mix-only stand use `terminate_crop` (or `graze_cover_crop` when a ruminant herd exists) as the enabling tool. Keep `get_intercrop_status` for young stands.
- **Positive regression:** A 10-day companion alert names `get_intercrop_status`, not `terminate_intercrop`; a cover-mix-only stand alert names `terminate_crop`.
- **Negative regression:** A 31-day companion still alerts with `terminate_intercrop`, and the alert clears after termination.

### IC-60-5 - Full per-cover N credit repeats within one crop year

- **Severity:** Medium (economically repeatable credit)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#terminateIntercrop`
- **Why:** The only planting guard is an unterminated companion (`176-181`). Once terminated, the field accepts a new companion immediately, and after 30 days termination banks the full profile N again (`446-459`). A 365-day run can repeat roughly twelve 30-day cycles on one field with no biomass- or season-scaled credit.
- **Exact fix:** Require at least one completed crop year between companion termination and replant, or scale the N credit by stand age/biomass and cap it per field per crop year. Publish the chosen limit in the profile.
- **Positive regression:** A second `plant_intercrop` on the same field in the same crop year is refused (or the second credit is reduced), while next-year planting succeeds.
- **Negative regression:** A first 30-day clover stand still banks its published 55 kg/ha credit exactly once.

## Low

### IC-60-6 - Partial frozen water does not reduce grazing intake

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop`
- **Why:** `grazePaddock` is called without the optional water argument (`351-359`), so its `waterShare` is 1. `checkRotation` only refuses when the frozen fraction is at least 0.5 (`src/farmbench/engine/grazing.ts:470-476`); between 0 and 0.5 there is no intake reduction.
- **Exact fix:** Pass `{ tMinC, waterHeated: paddock.waterHeated }` to `grazePaddock` so the same freeze curve reduces intake.
- **Positive regression:** At a partially freezing night, credited intake is below the warm-night intake for identical forage.
- **Negative regression:** At a warm night, intake is unchanged.

### IC-60-7 - Competition lasts through day 60 inclusive

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/intercropping.ts#intercropFactor`
- **Why:** `age <= 60` applies the penalty on day 60 as well; the docs say the first 60 days (`lat.md/crops.md:103`).
- **Exact fix:** Use `age < 60` if day 60 is outside the establishment window, or update the published wording to "through day 60".
- **Positive regression:** Day 60 returns 1 under the strict wording.
- **Negative regression:** Day 59 still returns the profile competition factor.

### IC-60-8 - Intercrop status publishes only an alert count

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/intercropping.ts#get_intercrop_status`
- **Why:** `alerts: intercropAlerts(state).length` (`188`) gives no id, message, severity or enabling tool, so the agent must make a separate observation call to act.
- **Exact fix:** Return the bounded alert objects (id, severity, message, enablingTool) instead of the count, or add them alongside the count.
- **Positive regression:** Status shows the graze-floor alert and its `get_intercrop_status` enabling tool.
- **Negative regression:** A healthy field returns an empty alert array.
