# Findings and fixes — irrigation and water-rights farmer (v4)

Severity-ranked. Every v3 finding was re-opened against current source; no runtime probe is claimed ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = blocks strategy/crashes run; **High** = defeats a core mechanic or claimed settlement path; **Medium** = degraded/partial/unobservable; **Low** = minor prerequisite/UX. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## IW-01 — Critical — FIXED — Winterisation is reachable and burst pipes are recoverable

**Current evidence.** `src/farmbench/tools/registry-work-orders.ts:1305-1399`: `createWinteriseIrrigationWorkOrder` creates the order and, when no machine/operator is supplied, marks it `complete` and calls `applyWinteriseCompletion` directly (`:1378-1399`), stamping `winterisedYearIndex`/`winterisedDay` (`src/farmbench/engine/water-rights.ts:737-755`). `winterise_irrigation` is in the catalog capability set (`src/farmbench/catalog/equipment.ts:16`). A named deadline with `enablingTool:'winterise_irrigation'` is published (`src/farmbench/engine/observe-alerts.ts:653-654`), and `repair_burst_pipe` is a registered recovery tool (`src/farmbench/tools/registry/infrastructure.ts:364-383`). Source-verified, runtime not re-probed.

**Fix/test.** None required; keep a regression that irrigate → winterise → advance past day 280 + freeze yields no burst bill.

## IW-02 — High — FIXED — Frost protection resolves on the intended night and is priced

**Current evidence.** `armFrostProtection` sets `targetDay = clock.day` (`src/farmbench/engine/water-operations.ts:119-165`), `advanceWaterOpsNight` resolves due arms that same Night and stamps `frostGuardOrdinal: now` plus `frostGuardSurvivalFactor: outcome.survivalFactor` (`:167-213`). Agronomy consumes the guard when `frostGuardOrdinal === completedClock ordinal - 1` (`src/farmbench/engine/agronomy.ts:1001-1011`), applies `FROST_GUARD_BUFFER_C` (`:1016-1019`), prevents a hard kill when the guarded survival factor is positive (`:1021-1026`) and multiplies it into quality (`:1167`). Source-verified, runtime not re-probed.

## IW-03 — High — FIXED — ET-deficit/Ky yield math is live

**Current evidence.** `src/farmbench/engine/agronomy.ts:92` imports `etDeficitYieldFactor`; `:110-130` folds it into water quality with a `1 - waterStress(soil)` legacy fallback. `WATER_STRESS_KY`/`kyForCropStage` are defined in `src/farmbench/engine/yield.ts:118-205`. Source-verified, runtime not re-probed.

## IW-04 — High — FIXED — Per-zone VRI settlement is wired

**Current evidence.** `src/farmbench/engine/water-rights.ts:18-20` imports `settleVariableIrrigation` and `withIrrigationSettlement`; `applyIrrigateCompletion` calls them at `:1000` and `:1074`, writing `field.vriSettlement` (shape declared in `src/farmbench/engine/variable-irrigation.ts:26` and read at `src/farmbench/engine/crop-zones.ts:1031`). Source-verified, runtime not re-probed.

## IW-05 — Medium — FIXED — Buying a right no longer silently cripples well capacity

**Current evidence.** `src/farmbench/tools/registry/water.ts:139-152` computes `reliableFlowLpm` and `capacityLpm = reliableFlowLpm * waterSourceDroughtAvailability(...)` via the catalog helpers, compares to prior capacity, and refuses with a `VALIDATION_ERROR` + reason when `allowCapacityRegression === false`. `get_water_status` exposes `selectWaterSource` advice (`:66-75`). Source-verified, runtime not re-probed.

## IW-06 — Medium — FIXED (partial) — Deadline surfaced; rights still on a separate read

**Current evidence (fixed half).** The winterisation deadline with `enablingTool:'winterise_irrigation'` is now in `src/farmbench/engine/observe-alerts.ts:653-654`, closing the v3 "no deadline" half. `get_water_status` publishes rights, wells, use and window advice (`src/farmbench/tools/registry/water.ts:45-90`).
**Residual.** `get_field_status` still carries `soilWaterMm` (`src/farmbench/tools/registry/observability.ts:176`) but not rights/annual cap/last-irrigation/window advice, so an agent reading only field status still cannot see its water budget. Source-verified, runtime not re-probed.
**Exact fix.** Add `rightsMl`, `usedMl`, `wellCapacityLpm`, `lastIrrigationDay` and `irrigationWindowAdvice` to the field row, or publish a cross-link from `get_field_status` to `get_water_status`.

## IW-07 — Medium — FIXED — Zone read sees precision-management zones

**Current evidence.** `get_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts:1563-1659`) calls `describeManagementZoneSeam` (`:1629`), which unions `field.zones` and `field.managementZones` (`src/farmbench/engine/crop-zones.ts:1057,1095-1101`). Source-verified, runtime not re-probed.

## IW-08 — Medium — FIXED — Fertigation no longer partially commits

**Current evidence.** `src/farmbench/tools/registry/crop-animal-expansion.ts:291-319` books irrigation into `irrigated.state`, then fertilizer; on fertilizer failure it returns the **original** `state` with `INSUFFICIENT_INVENTORY`, `order_input`, `codeHint:'NEEDS_INPUT_DELIVERY'` and `reason:'fertilizer could not be booked; irrigation was not committed'`. Source-verified, runtime not re-probed.

## IW-09 (PARTIAL) / IW-11 / IW-10 — FIXED

- **IW-09 benchmark:** `docs/reference/scripted-year-baseline.json:14-44` seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 unprofitable, seeds 2–3 profitable); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit. Residual: no irrigated-vs-dryland validity scenario; add one that fails when an irrigated run pays a burst bill or is worse off.
- **IW-11:** `src/farmbench/engine/water-operations.ts:319-334` returns `NOT_FOUND` with `enablingTool:'install_tile'`.
- **IW-10:** `normalizeWater` writes `lastIrrigationDay` (`src/farmbench/engine/water-rights.ts:89` region) and `applyIrrigateCompletion` writes both year index and day (`:879-880` region).

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

IW-06 residual was re-read after the commit: `get_field_status` still exposes `soilWaterMm` but no rights/annual-cap/last-irrigation keys (`src/farmbench/tools/registry/observability.ts:172-261`). IW-09 residual remains an evidence gap. Landed automation/power, imagery and spatial helpers do not put the water budget on the field read or add an irrigated-vs-dryland validity scenario.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

IW-01, IW-02, IW-03, IW-04, IW-05, IW-07, IW-08, IW-10 and IW-11 are closed in current source. IW-09 is only PARTIAL at benchmark level (seed 1 unprofitable, no irrigated-vs-dryland band). IW-06 is mostly closed (deadline added; field-read residual). No NEW or REGRESSED defect found.

## Recommended fix order

1. IW-06 residual — put the water budget on the field read (cheap, agent-facing).
2. IW-09 residual — commit an irrigated-vs-dryland validity scenario after calibration.
3. Preserve all FIXED paths and their regression tests; do not reintroduce the winterisation dead end or the one-day-late frost guard.
