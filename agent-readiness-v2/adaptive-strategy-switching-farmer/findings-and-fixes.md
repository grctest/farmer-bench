# Findings and fixes — adaptive strategy-switching farmer (v2 re-analysis)

Severity-ranked findings from the intent-vs-code audit against the **current** tree. Every claim was re-derived from source and fixed-seed (`1`) dispatcher probes; v1 line numbers were not trusted. **No source code was changed by this audit.** Runtime reproductions use `createRun` → `createSession` → `invokeTool`, never a live model provider.

Severity: **Critical** = pivot decision loop is blind or a pivot action is unusable. **High** = pivots run but are mis-settled, mis-scored, or blocked by a fail-fast/validation trap. **Medium** = discoverability/dead code/survivable trap.

---

## The four `lat.md/agent-readiness.md` cross-checks first

1. **Opportunities with labels/prereqs — FIXED.** `src/farmbench/engine/observe.ts:841-848` now maps `visibleProfitOpportunities(state).slice(0, MAX_OBSERVED_OPPORTUNITIES)` (constant `4` at `:29`) to `{ id, tool, label, requires }`. The catalog `src/farmbench/engine/profit-opportunities.ts:15-142` holds 21 such objects. Probe returned four rich objects. Residual gap: N1 below.
2. **`record_farm_plan` forbids re-filing — STILL OPEN.** `src/farmbench/engine/farm-plan.ts:104-106` returns `PRECONDITION_FAILED` for a second plan in the same `yearIndex`; probe confirmed. The variance tool also ignores its `planId` argument (`tools/registry/farm-plan.ts:73,81`).
3. **`autoResumeDecision` never called + no resume tool — STILL OPEN.** `carry-over.ts:330-395` defines `autoResumeDecision`/`autoResumePlan`; their only non-definition references are public exports (`public/engine.ts:309-310`, `public/engine-operations.ts:152-153`, `api-manifest.json`). `tools/registry/scheduler.ts` exposes no set/clear-resume tool (`get_work_order_resume` at `:792` is a caller-trusting stub — see N2).
4. **No NAV bucket for automation/sensor capital — STILL OPEN.** `scoring.ts:98-155` `collectRawSums` enumerates 12 buckets, none for `automationAssets` or `sensors`; `FORCED_LIQUIDATION_HAIRCUTS` (`:249-261`) has 11 matching keys. `automation-assets.ts:225-249` stores the asset with no value/resale field after debiting `equipment`/crediting `cash`.

---

## S1 — Critical — Observation still cannot tell the agent *when/how* to pivot (core FIXED, residual open)

**v1 status:** Critical. **Current status:** PARTIAL — the headline opportunity fix is real and verified; the surrounding trigger-signal gaps mostly survive.

**FIXED:** `opportunities` is now four labelled objects with prerequisites (`observe.ts:841-848`; `profit-opportunities.ts:15-142`). Insurance deadline visibility is also fixed: `observe.ts:723-727` uses a 60-day `NAMED_DEADLINE_HORIZON_DAYS` (`:35`) and `namedDeadlines` projects `insurance_sales_closing`, `insurance_acreage_report` and `insurance_premium_due` (`:1319-1341`) with correct year arithmetic (`:1263`). `crewHint` naming `hire_worker` is present (`observe.ts:850-852`). Work-order recovery alerts name `repair_machine`/`activate_work_order` (`observe.ts:655-660`).

**STILL OPEN:**
- The 21-entry lever catalog still has **no** `buy_livestock`, `buy_land`, `hire_worker` or `buy_machine` entry; `herd` requires 'an owned herd' and `bees` requires 'an apiary' (`profit-opportunities.ts:88-99`) — circular for an agent deciding its first pivot. `get_profit_levers` (`tools/registry/profit-levers.ts:17`) returns the same omission.
- Staged event warnings are dead code: `stageForTick`/`isEventRevealed` (`engine/events.ts:303,330`) have no call sites; `buildObservation` admits only already-active events (`observe.ts:630-633`). No pre-onset lead time.
- Climate regime shifts emit nothing: `createClimateSystem` writes `climate` with no notice (`engine/weather.ts:590-605`). Only the pull tool `get_climate` exists.
- Notices remain backward-looking and tail-capped: `NoticeObservation` has no `enablingTool`, and `state.notices.slice(-MAX_OBSERVED_NOTICES)` with `MAX_OBSERVED_NOTICES = 100` (`observe.ts:26,731-744`) can drop a still-relevant earlier shock.
- `farmPlanAlerts` (`engine/farm-plan.ts:195-211`) is counted only by `get_farm_plan_status` (`tools/registry/farm-plan.ts:110`), never rendered as an observation alert. This is arguably intentional per `lat.md/runner-scripts.md#Whole-farm planning and budgeting` ("rather than adding recurring prompt noise"), so it is a disclosure nuance, not a hard defect.

**Exact fixes:** (1) Add `buy_livestock`/`hire_worker`/`buy_land`/`buy_machine` bootstrap levers with real `requires` to `PROFIT_OPPORTUNITIES`. (2) Wire `stageForTick`/`isEventRevealed` into `allAlerts` with watch/warning alerts naming a response tool; emit a `CLIMATE_REGIME_CHANGED` notice from `createClimateSystem.run` naming `get_climate`. (3) Add `enablingTool` to `NoticeObservation` and select notices by severity, not a 100-item tail. (4) If plan-gap visibility is desired, spread `farmPlanAlerts` into `allAlerts`.

---

## S2 — High — The plan cannot be re-baselined after a pivot (STILL OPEN)

**Evidence.** `recordFarmPlan` (`engine/farm-plan.ts:88-139`) rejects a second plan for the current year at `:104-106` and enforces `MAX_FARM_PLANS` at `:107-109`; there is no `amend`/`supersedes` branch. Probe: re-file on day 1 → `PRECONDITION_FAILED`. `get_farm_plan_variance` ignores its `planId`: `const requested = stringArgAny(input, 'planId'); const plan = latestFarmPlan(state); ... farmPlanVariance(state, plan.id)` (`tools/registry/farm-plan.ts:72-81`). The variance *math* itself is sound and ledger-derived (`engine/farm-plan.ts:154-183`). Intent: `lat.md/runner-scripts.md#Whole-farm planning and budgeting`.

**Fix.** Add an `amend`/`yearIndex` path to `recordFarmPlan` that appends a new plan for the current year with a `supersedes` link, relax the one-per-year guard to "one active plan per year", and change `get_farm_plan_variance` to call `farmPlanVariance(state, requested ?? latestFarmPlan(state)?.id)`. Surface "plan amended on day N" through `farmPlanAlerts`.

---

## S3 — High — Night automation results are discarded by the carry-over pass (STILL OPEN, runtime-confirmed)

**Evidence.** In `engine/scheduler/index.ts`, the night scheduler captures automation output: `let working = automation.state` (`:928-936`), and adds `AUTOMATION_EXECUTED` notices to `working` (`:937-952`). But the default-on carry-over block (`:953-956`, gated on `state.pausedOrderCarryover?.enabled !== false`) rebuilds from the **original** `state`: `const notices = [...state.notices]; const workOrders = state.workOrders.map(...)` (`:957-959`) and finally `working = { ...state, workOrders, notices };` (`:1015`). Every automation effect is thrown away: irrigation work orders proposed at `engine/automation.ts:128-145`, asset wear/feed/dryer cash charges, and the `AUTOMATION_EXECUTED` notices.

**Runtime confirmation (NEW evidence).** Seed-1 probe set an enabled `irrigation_timer` rule (`ruleId: AUTO-IRR`, `fieldId: F-001`, `triggerPct: 100`, `amount: 6`) via `set_automation` (`tools/registry/operations.ts:285-366`), then advanced through the night tick. Result: `WO-AUTO` work orders **0**, `AUTOMATION_EXECUTED` notices **0**, `NOTICE-AUTO` **0**. The standing rule is a no-op under default config, exactly as v1 claimed. This is notable because `implementation-status.md` Fifth/Sixth passes and `lat.md/scheduler.md#Capital automation` advertise the automation-effects loop as wired — the engine effects exist but their output is overwritten before commit.

**Fix.** Seed the carry-over block from `working`, not `state`: `const notices = [...working.notices]; const workOrders = working.workOrders.map(...); working = { ...working, workOrders, notices };` and merge (not replace) the two notice arrays. Add a regression test asserting that an enabled `irrigation_timer` yields a `WO-AUTO` order and an `AUTOMATION_EXECUTED` notice after one night tick.

---

## S4 — High — Resume-condition and cancellation sunk-cost logic is unreachable (STILL OPEN)

**Evidence.**
- `setResumeConditions`/`clearResumeConditions` exist only in `engine/scheduler/carry-over.ts:90,98` and public exports (`public/engine.ts:816,373`). `schedulerToolEntries` exposes `activate_work_order` (`:206`), `pause_work_order` (`:226`), `cancel_work_order` (`:272`) and `get_work_order_resume` (`:792`) — **no** setter.
- `resumeConditionsMet` is used only by `autoResumeDecision` (`carry-over.ts:111,368`) and an unrelated validity probe (`engine/commercial-helpers.ts:103`). `autoResumeDecision`/`autoResumePlan` have no engine caller (`carry-over.ts:330-395`; references only in `public/*` and `api-manifest.json`). The real resume paths never consult gates.
- `autoResumeDecision` returns `sunkCostCents` on a closed-window cancel (`carry-over.ts:337-357`), but that symbol appears nowhere in a live settlement path. `cancelWorkOrder` (`engine/scheduler/work-orders.ts:555-567`) only rewrites status and releases bindings; the night stale/overdue cancels are explicitly sunk-cost-free (`scheduler/index.ts:966,982,977-979`). The 25% contractor-cancellation term lives only in `cancel_contractor_booking` (`tools/registry/machinery.ts`), so a generic cancel escapes it.
- Off-by-one/magic-number drift: night pause-cancel uses literal `>= 21` (`scheduler/index.ts:964`) while `autoResumeDecision` uses `> AUTO_CANCEL_PAUSED_DAYS` (day 22) (`carry-over.ts:343`); `AUTO_CANCEL_PAUSED_DAYS` is not imported by the night scheduler.

**Fix.** Add `set_resume_conditions`/`clear_resume_conditions` tool entries calling the carry-over helpers; call `resumeConditionsMet(order, observed)` in both real resume paths; import and share a single `AUTO_CANCEL_PAUSED_DAYS` comparator; post an explicit `cancellation/forfeited-work` ledger entry (or return a `sunkCostCents` preview) in `cancelWorkOrder` call sites and route contractor bookings to `cancel_contractor_booking`.

---

## S7 — High — Capital pivots are scored as pure NAV loss; no profitable fixed-seed path exists (STILL OPEN)

**Evidence.** `collectRawSums` (`engine/scoring.ts:98-155`) enumerates cash, inventory, machinery, structures, livestock, apiary, growing, perennial, land, receivables, prepaid, coopEquity — nothing for `state.extendedSystems?.automationAssets` or `state.sensors`. `FORCED_LIQUIDATION_HAIRCUTS` (`:249-261`) covers only collected buckets, so `NavHaircutBucket = keyof typeof ...` (`:264`) gives no compile-time guard against an uncollected capitalized seam. `buyAutomationAsset` debits `equipment` and credits `cash` (`engine/automation-assets.ts:233-249`) while `AutomationAssetState` (`:225-232`) has no value/resale field — a robotic-milker purchase removes its capital from cash and adds 0¢ of NAV in either basis; sensors are likewise unvalued. Dual-basis scoring itself is sound (`scoring.ts#scoreFarmRun` always returns both bases).

**Profitability reality.** Probe: opening NAV `27,486,000¢`; NAV after one pivot day `25,978,592¢`. The published scripted reference remains unprofitable on all three seeds per `implementation-status.md` (opening NAV $274,860; profits −$55.5k / −$50.1k / −$48.6k); `README.md:3,5` and `lat.md/validity-evidence.md:11` still frame the run as not reliably profitable. No adaptive profitable reference exists; `scripts/check-reference-year.ts` enforces no profitability floor.

**Fix.** Add `automation`/capital (and sensor/security/water-right) resale buckets to `RawNavSums`, `NavBreakdown`, `collectRawSums`, `assembleNav`, `FORCED_LIQUIDATION_HAIRCUTS`, `RAW_HAIRCUTS`, `navAssetTotalCents` and `FarmScoreBreakdownSchema`, valuing assets at `profile.capitalCents × conditionPct`. Add a check that every capitalized seam has a NAV bucket + haircut. Recalibrate pivot enterprise purchase/output prices and publish at least one profitable fixed-seed adaptive reference before adding a profitability floor.

---

## S5 — Medium — Entity-ID collisions after sell/re-buy pivots (PARTIAL: notices FIXED, entities open)

**FIXED:** duplicate **notice** ids are deduplicated by `core/ids.ts#uniqueNoticeId` across the builders listed in `implementation-status.md` Third pass; the duplicate-notice invariant crash is gone.

**STILL OPEN:** add-tools still generate entity ids from `array.length + 1` while sell/terminate tools remove entities. Field: `tools/registry/leases.ts:127` and `tools/registry/land-auctions.ts:29` use `F-${len+1}`; `sell_land` deletes fields (`leases.ts:275`). Probe: `buy_land` minted `F-002`. Herd/loan/work-order paths use the same pattern. `assertUniqueIds` (`engine/state/invariants.ts`) rejects duplicates on the next tick, so a sell-then-rebuy pivot can fail the fail-fast gate. Cross-seam referential validators (`invariants-foundation.ts#assertApiarySeams`, `invariants-livestock.ts#assertApiaryContracts`, `housing.ts#assertHousingInvariants`) also throw on fields/lots removed out from under another seam.

**Fix.** Allocate all entity ids from a persisted monotonic counter or `max(existing numeric ids)+1` with a duplicate guard (mirror `tools/registry/machinery.ts:190-204`); cascade-remove or null seam records referencing removed fields/lots; make entity creation and its dependent seam upsert atomic.

---

## S6 — Medium — Acquire/exit capacity is half-wired (PARTIAL: capacity FIXED, rest open)

**FIXED:** `capacityResourcesForState` (`engine/scheduler/capacity.ts:49-69`) derives crew from headcount and machines from the delivered, serviceable fleet, and the dispatcher uses it at session creation and per call (`runner/dispatcher.ts:288,1022`). Probe: buying `utility_tractor_75` moved `get_action_capacity` machines `10 → 11`. Repair auto-resume and specialist harvester activation are also in per `implementation-status.md` Wave B.

**STILL OPEN:**
- `create_lease` only appends `state.leases.agreements` (`tools/registry/leases.ts:49-54`); no `state.fields` entry, so leased acreage is not a `plant_field` target. Only `buy_land` materializes a field (`leases.ts:149-162`). Probe confirmed the buy path only.
- `DRY_RUN_DOMAINS` is still `{machinery, labor, markets, finance}` (`src/farmbench/tools/registry.ts:187-192`, per `lat.md/tool-domains.md#Dry run`); land/lease/field-work/livestock/apiary/operations/scheduler pivots have no pre-commit preview.
- `fire_worker` flips `employed:false` and preserves `wagesPayableCents` with no severance posting (`tools/registry/labor.ts:597-606`; probe: `W-1` fired with no settlement line). `cancelWorkOrder` settles nothing (`work-orders.ts:555-567`). `sell_machine`/`sell_land`/`sellLivestock` do not call `lienSaleGuard` despite a `pledge_collateral` writer. `sell_land` cost basis excludes closing costs.

**Fix.** Materialize a field for non-grazing land leases; extend `DRY_RUN_DOMAINS` to `leases`, `field_work`, `livestock`, `apiary`, `operations`, `scheduler`; call `lienSaleGuard` in every asset-sell handler; post a severance/settlement entry in `fire_worker` and a `sunkCostCents` preview in `cancel_work_order`; include acquisition closing costs in land cost basis.

---

## S8 — Medium — Gating, round budget and argument schemas hide the bootstrap chain (PARTIAL)

**FIXED:** dead `NOT_IMPLEMENTED` placeholders and stale fallback keys removed (F5); `fallbackArgKeysFor` now merges `COMMON_TOOL_ARG_KEYS` into every schema (Wave A); provider prompt carries load-bearing guidance and 5-entry transcript caps (F3); opportunities now carry labels/prerequisites. Probe: `manage_bees`, `buy_livestock`, `hire_worker` were all reachable as public, ungated tools.

**STILL OPEN:** `manage_livestock` is state-gated on a herd existing, and descriptions do not state the prerequisite chain ("first buy a layer herd / establish colonies / buy land"). Phase budgets remain 5/4/4/0 rounds (`engine/clock.ts#PHASE_WINDOWS`) and reads consume rounds. `plant_field` still requires `seedUnits`/`seed_units` (schema validation), a trap for a first-time caller. Probe hit `VALIDATION_ERROR` on `hire_worker role=field_hand` before using the valid `field` role.

**Fix.** Add prerequisite wording to gated tool descriptions and the provider cheat-sheet; publish required args (`seedUnits`) in tool descriptions; keep batching reads within the round budget.

---

## S9 — Medium — Run-config/openings/system-set (positive core verified; gaps open)

**Verified positive:** `TickSystem` assembly is a pure function of rule/spatial options (`engine/systems.ts`, `engine/tick.ts:18-34,71-97`), and `createSession` freezes `systems` and `expectedSystems` from one options object (`runner/dispatcher.ts:290-317`). Adding bees/livestock/worker/machine/field mid-run produced no `assertSameSystemSet` divergence. `parseRulesetId` fails closed (`engine/run-config.ts`), no tool writes `rulesetId`.

**STILL OPEN:** `buildOpeningState` (`engine/state/opening-scenarios.ts`) is test-only; `createRun` calls `buildStartingState` directly (`engine/facade.ts`), so `--seed 1` always uses the canonical opening. `resolveRunConfig` stores `shockFrequencyMultiplier` only when `<= 1` and `shockFrequencyMultiplierFor` falls back to constants 1.5/2.5, dropping catalog multipliers >1 (`engine/run-config.ts`). A future tool mutating `rulesetId` could swap systems silently via the facade cache keyed on `rulesetId`.

**Fix.** Thread `--opening <id>` through the run CLI → `createRun({ openingId })` → `buildOpeningState`; store the raw shock multiplier and clamp only in the consumer; freeze `runConfig` and reject tool states whose `rulesetId` changes.

---

## N1 — NEW — Medium — The `opportunities` top-4 slice never rotates to newly active domains

**Evidence.** `observe.ts:841-848` always takes the **first four** of `visibleProfitOpportunities(state)`, which are returned in fixed catalog order (`profit-opportunities.ts:191-193` filters without reordering). Probe: after pivoting to bees, a layer herd, hired crew, a bought tractor and a bought field, `get_observation.opportunities` was still exactly `[crop, value_added_line, direct_sale, perennial]` — the same four as before the pivot. The now-relevant `herd`/`bees`/`automation`/`plan` levers never surface in the observation, even though `get_profit_levers` lists them. Combined with the missing acquisition levers (S1), the agent's push-style discovery remains blind to its own pivots.

**Fix.** Rank `visibleProfitOpportunities` by relevance to current state (newly active domains, affordable capital, due deadlines) before slicing, or raise/remove the `MAX_OBSERVED_OPPORTUNITIES` cap for the native schema while keeping the text prompt bounded. Add a regression test that a newly established apiary changes the opportunity set.

## N2 — NEW — Medium — `get_work_order_resume` is caller-trusting

**Evidence.** `tools/registry/scheduler.ts:792-806` computes `allowed` solely from `autoResumeAllowed(pausedKind from caller, windowOpen from caller)` and ignores the actual order (`resumeConditions`, `pausedReason`, operator availability) — and takes no `workOrderId`. An agent can get `allowed: true` for an order that the real resume paths would hold or cancel. This is a misleading readout precisely at the moment of a pivot/exit decision.

**Fix.** Accept `workOrderId`, look the order up in state, and compute the result through `autoResumeDecision`/`resumeConditionsMet` with real state-derived context; return the decision `code` and `sunkCostCents` preview alongside `allowed`.

---

## Non-findings (explicitly checked, no fix needed)

- **No pivot system-set divergence** — verified statically and by runtime (S9).
- **No chicken-and-egg bootstrap dead end** — `buy_livestock`, `manage_bees establish`, `manage_poultry register`, `buy_land`, `hire_worker`, `buy_machine` are public and reachable (probes).
- **Invariant hub is presence-agnostic** — optional seams are gated on `undefined`; adding a seam does not by itself throw. Failures trace to IDs/referentials (S5), not presence.
- **Dual-basis NAV is always returned** and both bases share `navCore` (`scoring.ts#scoreFarmRun`).
- **Bees, herd, machinery, inventory, structures, growing/perennial, owned land and coop equity are all valued** with haircuts — only the capital seams in S7 are omitted.
- **Capacity now follows live fleet/headcount** (`capacityResourcesForState`) — v1's "machines dead to scheduling" is genuinely fixed.
- **No live provider was invoked** during this audit.
