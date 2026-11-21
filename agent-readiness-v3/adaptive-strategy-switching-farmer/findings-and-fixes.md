# Findings and fixes — adaptive strategy-switching farmer (v3 re-analysis)

Severity-ranked findings from the intent-vs-code audit against the **current** tree. Every claim was re-derived from source and seed-1 dispatcher probes (`createRun` → `createSession` → `invokeTool`, never a live model provider); v1/v2 line numbers were not trusted. **No source code was changed by this audit.**

Severity: **Critical** = the pivot decision loop is blind or a documented pivot action fatally breaks the run. **High** = pivots run but are mis-settled, mis-scored, or blocked by a fail-fast/validation trap. **Medium** = discoverability/dead code/survivable trap. **Low** = cosmetic/edge-case error classification with a workaround.

---

## Cross-check of the post-v2 remediation claims (`lat.md/agent-readiness.md`)

| Claimed closed | Current status | Evidence |
|---|---|---|
| "carry-over automation preservation" | **FIXED (verified)** | `src/farmbench/engine/scheduler/index.ts:980-1004,1009,1015,1084` seeds carry-over from `working`; probe produced a `WO-AUTO` order and `NOTICE-AUTO-0-3-0`. |
| "farm-plan amendments with re-baselined variance" | **BROKEN (NEW N3)** | `src/farmbench/engine/farm-plan.ts:112-145` appends a 2nd plan/year; `src/farmbench/engine/state/invariants-extra.ts:1325` rejects it. Probe crashed the next tick. |
| "NAV buckets for automation/sensor/water-right capital" | **FIXED (verified)** | `src/farmbench/engine/scoring.ts:46-50,91-107,216-217,325-360`; probe: security camera 400,000¢ → NAV `automationAssets` 0→400,000¢. |
| "read-only tools in reflection" | **FIXED with one exception** | `src/farmbench/runner/dispatcher.ts:482-496` keeps `get_*`/read-only in reflection but explicitly excludes `get_observation` (`:494`) — intentional per "memory is the only reflection surface". |
| "opportunities with labels/prerequisites" (v2) | **FIXED (verified)** | `src/farmbench/engine/profit-opportunities.ts:7-12,15-288`; `src/farmbench/engine/observe.ts:1142-1149`. |
| "resume gates / autoResumeDecision unreachable" (v2) | **PARTIALLY FIXED** | Tools added (`scheduler.ts:924-1059`), `autoResumePlan` called (`scheduler/index.ts:1089`), but night decisions are telemetry-only. |
| "profitability floors / fixed-cost calibration" | **STILL OPEN** | `docs/reference/scripted-year-baseline.json` loses ~$50k on all three seeds; `README.md:3,5`. |

---

## N3 — CRITICAL — NEW — Plan amendment crashes the fail-fast gate

**Evidence.** `recordFarmPlan` (`src/farmbench/engine/farm-plan.ts:94-157`) accepts `amend:true` (`:112-115`) and appends a new plan for the same `yearIndex` with `revision`/`supersedes` (`:129-145`). The tool advertises it: "Pass amend:true to re-baseline the current year with a supersedes link" (`src/farmbench/tools/registry/farm-plan.ts:26-27`). But `assertFarmPlanState` enforces one plan per crop year via `years.has(plan.yearIndex)` (`src/farmbench/engine/state/invariants-extra.ts:1321-1343`, specifically `:1325`) and throws `TypeError: farm plan ${plan.id} is invalid` (`:1340`). Invariants run on every tick (`lat.md/invariants.md#Invariant hub`, `src/farmbench/engine/tick.ts#runTick`).

**Runtime confirmation.** Seed-1 probe: `record_farm_plan` (OK, `FARMPLAN-0-1`) → `record_farm_plan amend:true` (OK, `FARMPLAN-0-2`, `revision:1`, `supersedes:FARMPLAN-0-1`) → `end_phase`×3/`end_day` ⇒ `TICK THREW: farm plan FARMPLAN-0-2 is invalid`. A single-plan control passed the identical phase close (`CONTROL TICK OK day 2`). `get_farm_plan_variance planId=FARMPLAN-0-2` works in isolation, so the variance math is sound — only the amended state is invalid.

**Impact.** The entire "changed plan is reflected in variance" contract (stage 7) is unusable: the moment a re-baselined plan exists, the run cannot advance. This is the single most important blocker for an adaptive agent whose purpose is mid-season re-planning.

**Fix.** In `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1321-1343`), replace `years.has(plan.yearIndex)` with a revision-aware rule: keep the `ids` uniqueness check, require `plan.supersedes === undefined || ids.has(plan.supersedes)`, and cap one plan per year with no `supersedes`. Add a regression test that files, amends, ticks, and asserts invariants hold and `latestFarmPlan` returns the amendment. Do not instead remove `amend` from the tool — re-baselining is the scenario's core requirement.

---

## S2 — HIGH — PARTIAL / regressed — Plan re-baselining (variance selection fixed, amendment fatal)

**v1 status:** High. **v2 status:** High/STILL OPEN. **v3 status:** PARTIAL — `planId` selection fixed, `amend` branch added but crashes (N3).

**Fixed:** `get_farm_plan_variance` now resolves a requested `planId` before falling back to `latestFarmPlan` (`src/farmbench/tools/registry/farm-plan.ts:73-79`), closing the v1/v2 "planId ignored" gap. `FarmPlan` carries `revision`/`supersedes` (`src/farmbench/engine/farm-plan.ts:28-32`). **`get_farm_plan_variance` with the amended plan id returned OK in probe.**

**Open:** the amendment itself is invalid state (N3). `get_farm_plan_status` only counts `farmPlanAlerts` rather than surfacing the "amended on day N" message (`src/farmbench/tools/registry/farm-plan.ts:116`; `src/farmbench/engine/farm-plan.ts:231-239`).

**Fix:** same as N3; additionally spread `farmPlanAlerts` into observation alerts if the change should be visible in the prompt.

---

## S1 — HIGH — PARTIAL — Trigger signals: push gaps remain after the opportunity fix

**v1 status:** Critical. **v2 status:** Critical/PARTIAL. **v3 status:** PARTIAL.

**Fixed:** (a) `opportunities` are labelled objects with prerequisites and now include bootstrap levers `bootstrap_herd`/`bootstrap_crew`/`bootstrap_land`/`bootstrap_machine` (`src/farmbench/engine/profit-opportunities.ts:192-214`; `src/farmbench/engine/observe.ts:1142-1149`); (b) `NoticeObservation.enablingTool` via `noticeEnablingTool` for five codes (`observe.ts:981-990,1953-1967`); (c) 60-day named deadlines plus RMA Dec-10 cutoff with `report_crop_loss` (`observe.ts:49,947-977`); (d) staged event summaries are pull-reachable through `get_events action=summary|stages` and `get_events_summary` (`src/farmbench/tools/registry/events.ts:22-82`, `src/farmbench/engine/events-breadth.ts:12,64-84,139-159`) — v2's "all staged warnings are dead code" was too strong.

**Open:** (a) climate regime shifts emit no notice (`src/farmbench/engine/weather.ts:554-605`) — only `get_climate` pull; (b) `stageForTick`/`isEventRevealed` (`src/farmbench/engine/events.ts:303,330`) still have no callers and `buildObservation` shows only same-day events (`observe.ts:995-1011`), so no push alert with a response tool before onset; (c) `noticeEnablingTool` covers only five codes — no supply-shock/market-report/insurance entries; (d) notices still tail-capped at 100 (`observe.ts:40,978-979`); (e) `farmPlanAlerts` not rendered in observation (advisory).

**Fix:** emit `CLIMATE_REGIME_CHANGED` from `createClimateSystem.run` naming `get_climate`; wire staged summaries into `allAlerts`; extend `noticeEnablingTool`; select notices by severity rather than a 100-item tail.

---

## S3 — HIGH — FIXED — Night automation preserved by carry-over

**v1/v2 status:** High/STILL OPEN. **v3 status:** FIXED and runtime verified.

`createSchedulerSystem` seeds `let working = automation.state` (`src/farmbench/engine/scheduler/index.ts:980-988`), merges `AUTOMATION_EXECUTED` notices into `working` (`:989-1004`), and the default-on carry-over block rebuilds from `working`: `const notices = [...working.notices]` (`:1009`), `working.workOrders.map(...)` (`:1015`), `working = { ...working, workOrders, notices }` (`:1084`). It no longer overwrites from the original `state`. Probe: an enabled `irrigation_timer` yielded 1 `WO-AUTO` order and `NOTICE-AUTO-0-3-0` after one night tick. No fix needed.

---

## S4 — HIGH — PARTIAL — Resume/cancellation logic now reachable but incomplete

**v1/v2 status:** High/STILL OPEN. **v3 status:** PARTIAL.

**Fixed:** `set_resume_conditions` and `clearResumeConditions` are tools (`src/farmbench/tools/registry/scheduler.ts:924-982`); `get_work_order_resume` takes `workOrderId`, looks up real state, and calls `autoResumeDecision` (`scheduler.ts:849-918`) — N2; `resume_work_order` re-validates gates and activates (`scheduler.ts:986-1059`); `autoResumePlan` is called by the night scheduler (`src/farmbench/engine/scheduler/index.ts:1089-1098`). `carry-over.ts` constants are shared (`:20,27,36`).

**Open:** night `autoResumePlan` only fills `resumeTelemetry.plannedResumes` (`:1096-1114`); decisions are not applied and `observed` is not passed, so `resumeConditionsMet` is not consulted at night (`carry-over.ts:366-375`). `sunkCostCents` is a preview only; `cancelWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts`) posts nothing. `autoResumeDecision` still uses `> AUTO_CANCEL_PAUSED_DAYS` (`:343`) while the night stale cancel uses `>= AUTO_CANCEL_PAUSED_DAYS` (`scheduler/index.ts:1023`) — the off-by-one drift v2 flagged survives.

**Fix:** apply eligible night resume decisions (or document agent-driven resume and drop `plannedResumes`); pass state-derived `ObservedConditions`; post `sunkCostCents` on cancel; share one `AUTO_CANCEL_PAUSED_DAYS` comparator.

---

## S7 — HIGH — PARTIAL — NAV capital buckets fixed; profitability still open

**v1/v2 status:** High/STILL OPEN. **v3 status:** PARTIAL.

**Fixed:** `RawNavSums`/`NavBreakdown` include `automationAssets`, `sensors`, `waterRights` (`src/farmbench/engine/scoring.ts:46-50,91-107,129-155,216-217,247-249,325-360,479-481`); `FORCED_LIQUIDATION_HAIRCUTS` and `RAW_HAIRCUTS` cover them (`:325-360`). Probe: `security_camera` (400,000¢) → `automationAssets` NAV 0→400,000¢. `CHANGELOG.md:14` and `lat.md/agent-readiness.md:25` match code.

**Open (external data):** all reference seeds lose ~$50k (`docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -5,634,594`; seeds 2/3 similar); no profitability floor; no adaptive profitable reference (`README.md:3,5`; `lat.md/agent-readiness.md:27,35`). `scripts/check-reference-year.ts` enforces no floor.

**Fix:** none in code without calibrated economics; publish an adaptive reference only after fixed-cost/yield calibration, then add a floor.

---

## S5 — MEDIUM — PARTIAL — Entity-id collisions after sell/re-buy (herds remain)

**v1/v2 status:** High→Medium/PARTIAL. **v3 status:** PARTIAL.

**Fixed:** notice ids deduplicated by `uniqueNoticeId` (`src/farmbench/core/ids.ts`); field ids use `max(existing)+1` (`src/farmbench/tools/registry/leases.ts:51-61`, `src/farmbench/tools/registry/land-auctions.ts:35`); machine ids guarded by a while-loop and `DUPLICATE_MACHINE` (`src/farmbench/tools/registry/machinery.ts:268-278`). Probe: `buy_land`/`create_lease` minted `F-002`, `buy_machine` minted `M-11`.

**Open:** herd ids still `H-${state.livestock.length + 1}` with no guard (`src/farmbench/tools/livestock/registry-livestock-sales.ts:949`) while herds are spliced out (`registry-livestock-depth.ts:342,487`, `registry-livestock-followups.ts:404`, `src/farmbench/tools/registry/markets.ts:1549`). Worker ids `W-${existing.length+1}` (`src/farmbench/tools/registry/labor.ts:287`) are safe because `fire_worker` keeps the array.

**Fix:** allocate herd ids from `max(existing H- numeric ids)+1` with a duplicate guard; add a sell-then-rebuy regression test.

---

## S6 — MEDIUM — PARTIAL — Capacity/lease/dry-run fixed; exit settlement gaps survive

**v1/v2 status:** High→Medium/PARTIAL. **v3 status:** PARTIAL.

**Fixed:** `capacityResourcesForState` derives crew/machines from live state (`src/farmbench/engine/scheduler/capacity.ts:55-69`, dispatcher `:380,1310`), probe crew 1→2 and machines 10→11; `create_lease` materializes a plantable field (`src/farmbench/tools/registry/leases.ts:74`); `DRY_RUN_DOMAINS` covers ten domains (`src/farmbench/tools/registry.ts:191-202`), probes returned cost previews for `buy_machine`/`sell_machine`/`fire_worker`.

**Open:** `fire_worker` posts no severance (`src/farmbench/tools/registry/labor.ts:653-667`); `lienSaleGuard` absent from `sell_machine`/`sell_land`/livestock sales (only in `markets.ts:30,175,1108` and `market-channels.ts:20,219`) despite `pledge_collateral` (`finance-credit.ts:424`); `cancel_work_order` posts no sunk cost; `sell_land` cost basis excludes closing costs.

**Fix:** post severance via `retentionOfferCents` (`src/farmbench/engine/labour-management.ts:71-84`); call `lienSaleGuard` in every asset-sale handler; post `sunkCostCents` on cancel; include acquisition closing costs in land basis.

---

## S8 — MEDIUM — PARTIAL — Bootstrap discovery improved; arg traps remain

**v1/v2 status:** Medium/PARTIAL. **v3 status:** PARTIAL.

**Fixed:** prerequisite wording added to tool descriptions (e.g. `plant_field` now documents machine+operator; `record_farm_plan` documents `amend`; `get_profit_levers` documents prerequisites); bootstrap levers present; fallback schemas merge common keys; opportunities carry labels/requires. Probe confirmed all target tools reachable.

**Open:** `manage_poultry action=register` needs `herdId` and returns `UNKNOWN_HERD` without it (`src/farmbench/tools/registry/poultry.ts:27-45`); `plant_field` needs `seed_units`; `buy_machine` needs `equipmentId` (wrong key ⇒ `UNKNOWN_EQUIPMENT`, `machinery.ts:228-239`); round budgets remain 5/4/4/0 (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`) and reads consume rounds.

**Fix:** publish required args and prerequisites in descriptions/cheat-sheet; batch reads; add cheap arg aliases via `stringArgAny`.

---

## S9 — MEDIUM — STILL OPEN — Run-config/opening gaps (system-set safety positive)

**v1/v2 status:** Medium/PARTIAL. **v3 status:** STILL OPEN (the positive core still holds).

**Verified positive:** `TickSystem` assembly is a pure function of run options (`src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/tick.ts#runTick`), `createSession` freezes systems from one options object (`src/farmbench/runner/dispatcher.ts:290-317`), no tool writes `rulesetId`, `parseRulesetId` fails closed (`src/farmbench/engine/run-config.ts`). Probes adding seams never diverged the system set.

**Open:** `buildOpeningState` is test-only (`src/farmbench/engine/state/opening-scenarios.ts:71`); `createRun` calls `buildStartingState` directly, so seed 1 always gets the canonical opening. `resolveRunConfig` stores `shockFrequencyMultiplier` only when `<= 1` (`src/farmbench/engine/run-config.ts:240-242`) and `shockFrequencyMultiplierFor` falls back to constants (`:252-264`), dropping catalog multipliers >1. Facade system cache keyed on `rulesetId` could swap systems silently if a future tool changed it.

**Fix:** thread `--opening <id>` → `createRun({ openingId })` → `buildOpeningState`; store raw multiplier and clamp in consumer; freeze `runConfig` and reject `rulesetId` changes.

---

## N1 — MEDIUM — NEW (v2) — FIXED — Opportunities rotate to newly active domains

**v2 status:** NEW/STILL OPEN. **v3 status:** FIXED and verified.

`visibleProfitOpportunities` now maps each lever through `opportunityRelevance` and sorts by relevance before filtering (`src/farmbench/engine/profit-opportunities.ts:383-495`); `buildObservation` takes the top four of that sorted list (`src/farmbench/engine/observe.ts:1142-1149`). Probe: before apiary, opportunities were `[poultry, crop, livestock_processing, herd]`; after `manage_bees establish`, `bees` became first. No fix needed.

---

## N2 — MEDIUM — NEW (v2) — FIXED — `get_work_order_resume` no longer caller-trusting

**v2 status:** NEW/STILL OPEN. **v3 status:** FIXED and verified.

`get_work_order_resume` accepts `workOrderId`, looks the order up in state, returns `UNKNOWN_WORK_ORDER`/`not_paused`, and calls `autoResumeDecision` with real `currentDay`/`windowOpen`/`operatorAvailable` (`src/farmbench/tools/registry/scheduler.ts:849-918`); legacy `pausedKind`/`windowOpen` args are retained only for the no-id fallback (`:889-896`). Probe confirmed id-based lookup and `not_paused` result. No fix needed.

---

## N4 — LOW — NEW (v3) — `pause_work_order` misclassifies a legal precondition as a harness error

**Evidence.** Seed-1 probe: `pause_work_order` on a `proposed` work order returned `HARNESS_ERROR` with `harness:true` and `invalid work order transition: proposed -> paused_operator` (`src/farmbench/tools/registry/scheduler.ts:283`; transition guard in `src/farmbench/engine/scheduler/work-orders.ts`). The tool description does not state that an order must be active before it can be paused. This blocks exercising `set_resume_conditions`/`get_work_order_resume`/`resume_work_order` on a freshly proposed order, though activating first is a valid workaround and no state corruption occurs.

**Fix.** Return a domain rejection code (e.g. `INVALID_TRANSITION`) from the pause handler for `proposed`, and add "activate the order before pausing" to the description.

---

## Non-findings (explicitly checked, no fix needed)

- **No pivot system-set divergence** — verified statically and across multiple day advances (S9).
- **No bootstrap dead end** — bees, herd, poultry (with `herdId`), land, lease, crew, machine all created via public ungated tools.
- **Invariants accept new optional seams** — adding a seam does not itself throw; failures trace to the amendment conflict (N3) or id/referential edges (S5), not presence.
- **Dual-basis NAV always returned** and both bases share `navCore` (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `lat.md/scoring.md#NAV and outcomes`).
- **Bees, herd, machinery, inventory, structures, growing/perennial, owned land, coop equity, automation, sensors, water rights are all valued** with haircuts (`scoring.ts:91-107,325-360`) — only the economics of profitability remain open (S7).
- **Capacity follows live fleet/headcount** (`capacityResourcesForState`), machine and worker counts verified by probe.
- **`get_observation` suppression in reflection is intentional** (`src/farmbench/runner/dispatcher.ts:494`), not a regression.
- **No live provider was invoked** during this audit.
