# Findings and fixes — zone observability and exactly-once settlement

**Verdict: READY-WITH-GAPS.** Exactly-once per-zone settlement and per-tick advancement are live and
structurally correct. The gaps are observability (skip notices are ephemeral; zone detail reports
field-level crop state) and error-taxonomy consistency in the named helpers. All findings below are
**source-verified** in the current checkout; **runtime behavior was not re-probed** (operator forbids
tests and no live provider/dispatcher probe was run), so each finding cites a file/symbol pair with
its live-caller chain rather than a runtime observation.

Severity counts: **Medium 3, Low 3** (6 findings).

---

## F1 [Medium] Mixed-field skip notice is not persisted — the observability finding

- **Where:** `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` (`:148-162`).
- **Live caller chain:** `mixedFieldNotice` ← `src/farmbench/tools/registry-work-order-planting.ts:2236`
  → `data.notices` at `:2279`; ← `src/farmbench/tools/registry-work-order-harvest.ts:946` →
  `data.notices` at `:964`; ← `src/farmbench/tools/registry-work-orders.ts:336/1935/2334` →
  `data.notices` at `:343`. Public notice reads use `state.notices`:
  `src/farmbench/tools/registry/observe.ts:492` (`get_notices`) and `:1488` (`recentNotices`),
  `src/farmbench/engine/observe.ts#buildObservation`.
- **Why:** A skipped zone is returned once in the tool result and then vanishes. After `end_phase`
  the agent cannot recover that a zone was skipped, so a partial mixed-field pass can look like a
  complete one. The skip does not settle (correct), but it also does not surface (defect).
- **Fix:** In each whole-field work-order handler, append the notice to `state.notices` with a
  stable id (`NOTICE-<year>-<day>-MIXED-<fieldId>-<orderId>`) and include the per-zone `zoneResults`
  codes; attach `enablingTool: 'get_zone_detail'` and route through `noticeEnablingTool`. Add a
  fixed-seed probe asserting the skip is in `get_notices`/`get_observation` after the round.
- **Prior audit:** still present (F2); call sites unchanged at `:2279/:964/:343`.

## F2 [Medium] `get_zone_detail` reports whole-field crop state and fabricated cells

- **Where:** `src/farmbench/tools/registry/observability.ts#get_zone_detail` (`:1224-1375`),
  specifically `:1344-1345` (`cropId: zone.cropId ?? field.cropStand?.cropId`,
  `stage: field.cropStand?.stage ?? null`) and `:1310-1316` (fabricated `cells` all labelled with
  the requested `zoneId`).
- **Live caller chain:** the tool itself is the public read surface; the true per-zone stand it
  ignores is written by `src/farmbench/engine/crop-zones.ts#plantZone:576-600` and mutated by
  `#advanceZoneTick:831-842`, and is correctly projected by `observe.ts#buildObservation:4418-4440`
  (`standStage`, `gddAccrued`, `gddTarget`, `status`) — so two public reads disagree.
- **Why:** An agent grounding in `get_zone_detail` sees the wrong stage/crop on a zoned field and
  a fake cell set, undermining the prompt's "compare per-zone crop state before and after" step.
- **Fix:** Read `zone.cropStand?.stage/gddAccrued/gddTarget/cumulativeQuality` and `zone.standStatus`
  first (fall back to field stand only when no zone stand, as `zone-nav.ts#zoneCropValues` does);
  prefer `zone.cropStand?.cropId` over the field rollup; replace synthetic cells with real
  membership from `grid-tick.ts#zoneStripsForField`/gridRef. Add a two-crop zoned-field assertion.
- **Prior audit:** prior F5 confirmed and broadened to the stage/cropId fallback.

## F3 [Medium] Zone lifecycle helpers throw raw `TypeError` for domain refusals

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone:489-492`, `#harvestZone:1238-1308`
  (and `TypeError` guards in `advanceZoneTick`, `applyZoneCompletion:63-65`,
  `crop-zone-commit.ts:996-1003/1267-1272` wrappers as plain `Error`).
- **Live caller chain:** `plantZone` ← `crop-zone-commit.ts:922` ← `scheduler/index.ts:1167`;
  `harvestZone` ← `crop-zone-commit.ts:1081` ← `scheduler/index.ts:1167`. Their planner siblings
  `zone-fanout.ts#planPlantFanout:260-264` / `#planHarvestFanout:306-341` return the same conditions
  as data codes. `classifyToolError` (`src/farmbench/tools/tool-codes.ts:1017-1026`) maps unexpected
  `TypeError`/`Error` to `HARNESS_ERROR`/`harness:true`; `ToolInputError`
  (`src/farmbench/core/errors.ts:142`) maps to `VALIDATION_ERROR`.
- **Why:** A bun probe driving the named helpers (as this prompt instructs) gets a harness-classified
  fault for an agent-input problem; the helper contract disagrees with its planner. Caveat: normal
  tool paths pre-validate via fanout, so this is not a routine tool-path failure — severity is the
  published-helper contract mismatch, not a routine agent-facing outage.
- **Fix:** Throw `ToolInputError`/`FarmBenchError` with the zone code in `plantZone`, `harvestZone`,
  `applyZoneCompletion`, `commitZone`, and convert `crop-zone-commit.ts` `Error` wrappers to typed
  errors preserving `{cause}`. Keep planned skips as early returns, not throws.
- **Prior audit:** prior F1 reframed (practical impact narrowed to the helper surface).

## F4 [Low] Fanout completeness is the caller's responsibility

- **Where:** `src/farmbench/engine/zone-fanout.ts#planPlantFanout:216` / `#planHarvestFanout:295`
  iterate `[...new Set(targetIds)]`; only `parseZoneScope`'s whole-field branch (`:86-88`, `:136`)
  enumerates all zones.
- **Live caller chain:** `registry-work-order-planting.ts:1946` / `registry-work-order-harvest.ts:700`
  → planners → one line per supplied id; no cross-check against the field's full zone list.
- **Why:** An explicit partial `zones[]` list silently omits zones with no outcome line (zoned scope
  is caller-limited by design; whole-field scope is complete).
- **Fix:** For whole-field scope, cross-check emitted ids against `zones.map(z => z.id)` and append
  an `UNPLANNED_ZONES` line for omissions; echo requested-vs-known ids in `zoneResults` for zoned
  scope.
- **Prior audit:** prior F3 confirmed.

## F5 [Low] Zonal development uses one field-level weather sample for all zones

- **Where:** `src/farmbench/engine/agronomy.ts:2124-2165` passes a single `soilTempC`,
  `tMinC/tMaxC`, `frostMinC`, `wfps`, `pondDepthMm`, `hailIntensity`, `domeLossPerDay` to
  `crop-zones.ts#advanceAllZones:851-871`; `zoneSoils`/grid cell truth are not consulted.
- **Live caller chain:** `agronomy.ts#createAgronomySystem` → `advanceAllZones` → one `input` object
  reused for every zone (`crop-zones.ts:861-869`). The per-phase `gddScale: 0.25` and one-call-per-
  zone-per-phase composition are correct; only the per-zone inputs are shared.
- **Why:** `lat.md/spatial-realism.md#Field zones` promises "local weather" for zones; a zone's own
  soil temperature/moisture cannot change its development.
- **Fix:** Derive per-zone inputs from `zoneSoils`/grid rollups and call `advanceZoneTick` per zone
  with its own sample; keep four-phase 0.25 composition.
- **Prior audit:** prior F4 confirmed.

## F6 [Low] No tick-driven end-to-end multi-zone advance/harvest/settle probe

- **Where:** `tests/unit/runner/zone-tools.test.ts:762` (zone verbs) and `:854` (whole-field
  fan-out) plant two zones, run orders, harvest two zones and assert two distinct lots, but mature
  the stands with `matureStands(...)` instead of driving `advanceAllZones` through real
  `end_phase` ticks. Helper-level advancement is unit-tested separately (`crop-zones.test.ts:80,
  164, 472`).
- **Why:** No committed artifact covers "plant → advance every tick → harvest → settle once per
  zone" across a 365-day season; the exactly-once guarantee rests on static caller chains here.
- **Fix:** Add a fixed-seed `--seed 1` probe/script through `createSession`/`invokeTool` that plants
  each zone, advances with real phase ticks to maturity, harvests each zone, replays
  `applyZoneCompletion`, and asserts one stand/zone, monotonic GDD, one lot/zone, one
  `ZONE_COMPLETE` event, and the persisted skip notice.
- **Prior audit:** partially resolved since prior F6 — the tool-level two-zone flow tests now exist,
  but the tick-driven advance leg is still missing.

---

## Verified working (source-verified, not findings)

- `advanceAllZones` maps every zone exactly once per phase (`crop-zones.ts:851-871`); its only live
  caller is `agronomy.ts:2124` with `gddScale: 0.25` (four phases = one day); failed/no-stand zones
  no-op inside `advanceZoneTick:723-724`.
- `planPlantFanout`/`planHarvestFanout`/`mixedFieldNotice`/`parseZoneScope`/`headlineSkips`,
  `plantZone`, `harvestZone`, `settleZonedHarvest`, `advanceAllZones`, `applyZoneCompletion`,
  `applyZoneDECommit`, `zoneCropValues` all have live callers (see README "Resolved since prior
  audit"); no dead published helper in this lens.
- Per-zone completion is idempotent at three layers: `newlyCompletedZones` (`work-orders.ts:1363`),
  `applyZoneCompletion` commit bit (`zone-commit.ts:66-68`), and D/E stand guards
  (`crop-zone-commit.ts:786-793`, `:1006-1029`). The double `commitZone` call in
  `scheduler/index.ts:1154` is redundant but idempotent on the same input — not a double-count.
- Skipped zones are **not** booked for harvest (`registry-work-order-harvest.ts:718-722`) and are
  filtered by readiness in `applyZoneDECommit:1006-1029`, so a skipped zone does not silently
  settle or double-count; the defect is notice persistence (F1), not settlement correctness.
- Each harvest lot id is zone- and year-unique (`crop-zones.ts:1392`, `L-{field}-{zone}-{crop}-Y{year}`).
- Per-zone crop state is correctly projected into `get_observation` (`observe.ts:4418-4440`), so the
  agent has a truthful read even though `get_zone_detail` (F2) does not.

## Priority order for fixes

1. **F1** — persist the mixed-field skip notice (central observability guarantee).
2. **F2** — correct `get_zone_detail` per-zone stand/cell reporting.
3. **F3** — unify helper error taxonomy with planner data codes.
4. **F4/F5/F6** — completeness guard, per-zone weather, and a tick-driven fixed-seed probe.
