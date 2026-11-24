# Findings and fixes — adaptive strategy-switching farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 finding marked `still-open`, `NEW`, `PARTIAL` or `FIXED`-with-residual was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = pivot action crashes or mis-settles a run; **High** = pivots blind/mis-scored/validation-trapped; **Medium** = survivable drift or discovery gap; **Low** = cosmetic error class. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## N3 — Critical — FIXED — Plan amendment no longer crashes the fail-fast gate

**Current evidence.** `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1314-1369`) now uses `currentByYear` (`:1321`) and `supersededTargets` (`:1322`). An amendment carrying `supersedes` is validated against its target: same `yearIndex`, `plan.revision === (superseded.revision ?? 0) + 1`, and no double-supersede (`:1349-1362`); only plans with **no** `supersedes` are subject to the one-per-year rule (`:1362-1366`). The old `years.has(plan.yearIndex)` unconditional rejection is gone. `recordFarmPlan` still appends amendments with `revision`/`supersedes` (`src/farmbench/engine/farm-plan.ts:112-145`, fields at `:28-31`) and now emits `farmplan:amended` alerts (`:244-249`). Source-verified, runtime not re-probed.

**Fix.** None required. Preserve with a regression that files → amends → ticks and asserts invariants hold and `latestFarmPlan` returns the amendment. Do not reintroduce the unconditional `years.has` check.

## S2 — High — FIXED — Re-baselined variance is valid state

**Current evidence.** `get_farm_plan_variance` resolves a requested `planId` before falling back to `latestFarmPlan`; the v3 amendment crash (N3) is closed, so the amended plan can survive the next tick. `farmPlanAlerts` now include an amended message (`farm-plan.ts:244-249`). Source-verified, runtime not re-probed.

**Residual (advisory).** Whether `get_farm_plan_status` renders the new alert in the prompt was not re-probed. **Fix (if needed):** spread `farmPlanAlerts` into `Observation.alerts`.

## S7 — High — PARTIAL — NAV buckets fixed; benchmark profitability only partly resolved

**Current evidence.** `RawNavSums`/`NavBreakdown` carry `automationAssets`, `sensors`, `waterRights` with haircuts (`src/farmbench/engine/scoring.ts`). Profitability: `docs/reference/scripted-year-baseline.json:16-44` seed 1 is `profitable: false` (−478,835¢) and seeds 2–3 are `profitable: true` (+945,707 / +1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable. Source/artifact-verified, runtime not re-probed.

**Caveat.** Downgraded from FIXED: seed 1 remains unprofitable, the benchmark is only 2/3 profitable, and no adaptive-pivot-specific band exists. **Fix:** calibrate fixed costs/yields and publish an adaptive reference; no arbitrary local constant is defensible.

## S3 — High — FIXED — Night automation survives carry-over

**Current evidence.** `createSchedulerSystem` runs night automations first and rebuilds carry-over from `working` (`src/farmbench/engine/scheduler/index.ts:980-1004,1009,1015,1084`); automation state/notices are no longer overwritten from the pre-automation `state`. Source-verified, runtime not re-probed. **Fix:** none; keep the `irrigation_timer` → `WO-AUTO` regression.

## S4 — High — still-open (partial) — Resume and sunk cost fixed; one drift remains

**Current evidence — FIXED.** The night block now computes `resumePlan = autoResumePlan(...)` with real window/operator/observed conditions (`scheduler/index.ts:1407-1421`) and **applies** it via `applyResumeDecisionPlan(working, resumePlan, completedClock)` (`:1422-1427`), which calls `resumeWorkOrder` (`:~1090`). Tools `set_resume_conditions`, `clearResumeConditions`, `get_work_order_resume`, `resume_work_order` exist (`src/farmbench/tools/registry/scheduler.ts`). The v3 "telemetry-only" finding is closed.

**Current evidence — NOW FIXED by the committed pass.** `sunkCostCents` is now derived in `src/farmbench/engine/scheduler/carry-over.ts:410,425,433,486-489` and posted by the scheduler (`src/farmbench/engine/scheduler/index.ts:1222`), so cancel no longer drops a sunk cost silently.

**Current evidence — STILL OPEN.** The off-by-one drift survives: `autoResumeDecision` uses `daysPaused > AUTO_CANCEL_PAUSED_DAYS` (`carry-over.ts:420`) while the night stale-cancel uses `>=` (`scheduler/index.ts:1315-1317`). Source-verified, runtime not re-probed.

**Exact fix.** Share one comparator for the cancel threshold; keep the new sunk-cost posting regression.

## S1 — High — still-open — Trigger signals remain pull-only

**Current evidence.** `noticeEnablingTool` still handles only five codes (`AUTOMATION_EXECUTED`, `OVERDUE_ORDER`, `CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN`, `ELEVATOR_REJECTED`; `src/farmbench/engine/observe-alerts.ts:1034-1047`) — no supply-shock, market-report or insurance entries. Climate regimes are drawn in `weather.ts:~712-751` but emit no `CLIMATE_REGIME_CHANGED` notice. `stageForTick`/`isEventRevealed` (`src/farmbench/engine/events.ts:657,684`) still have no callers, so staged summaries never become push alerts. Source-verified, runtime not re-probed.

**Exact fix.** Emit `CLIMATE_REGIME_CHANGED` from the climate system naming `get_climate`; fold staged event summaries into `allAlerts`; extend `noticeEnablingTool`; select notices by severity rather than a fixed tail.

## S5 — Medium — FIXED — Entity ids are monotonic

**Current evidence.** Herd creation uses `createId('herd', nextSequenceNumber('herd', state.livestock))` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1160`) instead of `H-${array.length + 1}`; field and machine ids are likewise max+1/while-loop guarded. Source-verified, runtime not re-probed. **Fix:** none.

## S6 — Medium — still-open (mostly fixed) — Exit settlement gaps

**Current evidence — FIXED.** `lienSaleGuard` is now called across asset sales (`src/farmbench/tools/registry/markets.ts:103`, `market-channels.ts:254`, `machinery.ts:521`, `leases.ts:330`, `machinery-auction.ts:158,348`, `manure.ts:49`), closing the v3 "absent from sale handlers" gap. `create_lease` materializes a plantable field; `DRY_RUN_DOMAINS` covers ten domains.

**Current evidence — OPEN.** `fire_worker` still returns `OK` with no severance posting (`src/farmbench/tools/registry/labor.ts:633-669`); `sell_land` cost basis excludes closing costs. **Fixed since v4's first pass:** lien guards now cover fruit/fish/land/grain/machinery/manure/finished-good sales, and `sunkCostCents` is posted on cancel (`scheduler/index.ts:1222`). Source-verified, runtime not re-probed.

**Exact fix.** Post severance via `retentionOfferCents`; include acquisition closing costs in land basis; keep the new lien/sunk-cost regressions.

## S8 — Medium — still-open — Required-arg traps and round budgets

**Current evidence — partly fixed by the landed pass.** `herdId` is now in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:274`) and `seed_units` is in `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:118`), covering two of the three v4 arg traps. **Still open:** `equipmentId`/`equipment_id` is absent from both key sets (wrong key ⇒ `UNKNOWN_EQUIPMENT`), and `PHASE_WINDOWS` round budgets remain 5/4/4/0 with reads consuming rounds. Source-verified, runtime not re-probed.

**Exact fix.** Add `equipmentId`/`equipment_id` to the fallback/cheat-sheet key sets; batch reads. Keep the new `herdId`/`seed_units` coverage.

## S9 — Medium — still-open — Config/opening gaps

**Current evidence.** `resolveRunConfig` still stores `shockFrequencyMultiplier` only when `<= 1` (`src/farmbench/engine/run-config.ts:288-291`), with a comment that higher tiers are derived from `difficulty`; `shockFrequencyMultiplierFor` (`:324+`) falls back to derived values. `buildOpeningState` remains test-only; `createRun` uses the canonical opening. Source-verified, runtime not re-probed.

**Exact fix.** Store the raw multiplier and clamp in the consumer; thread `--opening <id>` into `createRun({ openingId })`; freeze `runConfig`/reject `rulesetId` changes.

## N1 — Medium — FIXED — Opportunities rotate to newly active domains

`visibleProfitOpportunities` relevance-sorts before filtering; `buildObservation` takes the top four (`src/farmbench/engine/observe.ts`). Source-verified, runtime not re-probed. **Fix:** none.

## N2 — Medium — FIXED — State-derived resume read

`get_work_order_resume` takes `workOrderId`, looks up real state, calls `autoResumeDecision` (`src/farmbench/tools/registry/scheduler.ts`). Source-verified, runtime not re-probed. **Fix:** none.

## N4 — Low — still-open — `pause_work_order` error class

**Current evidence.** The description now says "Pause an active work order" (`src/farmbench/tools/registry/scheduler.ts:339`), clarifying the precondition, but no `INVALID_TRANSITION` domain code was added to the tool-code vocabulary; a `proposed`→`paused_operator` attempt still maps through the generic transition guard to a harness-classified error. Source-verified, runtime not re-probed.

**Exact fix.** Return a domain rejection code (e.g. `INVALID_TRANSITION`) from the pause handler for `proposed` and register it in `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`.

---

## v3 findings now closed by applied fixes

- **N3** (Critical) — revision-aware `assertFarmPlanState`; amendment no longer crashes the tick.
- **S2** (High) — amendment valid; `planId` variance selection retained; `farmplan:amended` alert added.
- **S7** (High, PARTIAL) — NAV capital buckets retained; benchmark flags now verified bidirectionally but seed 1 is unprofitable and no adaptive band exists.
- **S3** (High) — carry-over from `working` retained.
- **S5** (Medium) — monotonic herd/field/machine ids.
- **N1**, **N2** (Medium) — retained from earlier passes.
- Partial closures: **S4** (resume applied **and sunk cost now posted at `scheduler/index.ts:1222`**; only the off-by-one comparator remains), **S6** (lien guards added across sale paths; residual severance).

## Recommended fix order

1. S1 (push triggers) — the adaptive decision loop is still blind to staged signals.
2. S4/S6 residuals — false confidence in exit/resume accounting.
3. S8/S9/N4 — discovery and diagnostics.
4. Preserve all FIXED paths with their regression tests; do not reintroduce the unconditional one-plan-per-year check or an unprofitable baseline.
