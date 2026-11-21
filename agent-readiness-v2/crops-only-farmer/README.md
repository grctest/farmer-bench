# Crops-only farmer — agentic readiness audit (v2 re-analysis)

## Scope

This folder audits whether a **strictly crops-only** agent can run a full 365-day season end-to-end through FarmBench's public tool surface. The persona plants, tends, harvests, stores, dries, hauls, and sells crops; it never buys livestock, hires out animals, collects eggs/milk/honey, or uses bee/orchard/greenhouse/processing tools. Hired labour is considered only as a scheduler capacity input.

This is a **genuine re-analysis** of the current code, not a copy of `agent-readiness/crops-only-farmer/`. Every v1 finding was re-derived against current source and current fixed-seed (`1`) dispatcher probes. The v1 audits predate seven passes of fixes documented in `agent-readiness/implementation-status.md` and `CHANGELOG.md`.

## Method

- Grounded in all non-test `lat.md/*.md` design docs plus root `README.md`, with special attention to `lat.md/crops`, `lat.md/crop-operations`, `lat.md/scheduler`, `lat.md/machinery-labor`, `lat.md/land-water`, `lat.md/weather`, `lat.md/marketing-channels`, `lat.md/events-markets`, `lat.md/enterprise-economics`, `lat.md/tool-catalog`, `lat.md/tool-domains`, `lat.md/nutrient-herd-detail`, `lat.md/tools`, `lat.md/agent-readiness`, `lat.md/validity-evidence`.
- Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the stated current state, then **verified** each claim against source (no blind trust).
- Ran fixed-seed (`1`) dispatcher probes via `createRun` → `createSession` → `invokeTool` for orientation, acquisition, work orders, tending, marketing, and the built-in `crops_only`, `scripted_farm_year`, and `noop_loop` 365-day drivers. No live model provider was used.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`. All cited line numbers were checked against current files.

## Bottom line (fresh)

The crops-only loop is **mostly wired but not end-to-end playable or profitable**. The large class of v1 crash/exploit findings is fixed: same-day input orders no longer duplicate notice ids; crop-work tools bind a machine/operator or queue instead of charging a `proposed` order that never runs; settlement value and an extended grade table now reach cash in `sell_spot`; fallback schemas expose real arguments; work-order recovery alerts name the repair path; `start_work_order` guards effect-bearing operations; quality clamps and nutrient caps prevent the old invariant crashes.

What still breaks **now**:

1. **Irrigation still kills the run.** `irrigate_field` succeeds (a bound, `active` work order), then the next phase tick throws `water.lastIrrigation date is invalid` (`src/farmbench/engine/water-rights.ts:74-81`; probe-confirmed). Any crops agent that irrigates dies immediately.
2. **No profitable season.** Seed 1 `crops_only` = **−$90,418.78**, `scripted_farm_year` = **−$55,498.34**, `noop_loop` = **−$54,186.55**; the committed reference baseline is unprofitable on all three seeds. Fixed obligations exceed the margin from one 40-acre field, and the crops-only driver still destroys ~$36k more than doing nothing.
3. **`dry_run` is a live-state trap on crop tools.** `dry_run:true` bypasses the night phase gate (`src/farmbench/runner/dispatcher.ts:824-828`) and invokes the real handler on real state (`:1020`) because field-work/scheduler/inputs/storage are not dry-run domains (`src/farmbench/tools/registry.ts:187-192`).
4. **The reference driver's grain sale is still rejected.** Current `scripted.ts` never dries or schedules haul; seed 1 reports `rejectedCropLots: 1`, contradicting the "grain sale dry+haul fixed" claim in implementation-status. No crop revenue settles in that driver.
5. Agent-facing gaps remain: `scheduleHaulBooking` is still not a registered tool, `get_input_market` still returns `{available:0,discountCents:0}`, `ELEVATOR_REJECTED` still omits the drying recovery hint, and paused-order auto-resume / plan re-baselining have no scheduler or tool wiring.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | still-open | `irrigate_field` → next tick throws `water.lastIrrigation date is invalid` (probe-confirmed). |
| F-02 | Critical | FIXED | Same-day `order_input` calls use `uniqueNoticeId`; two orders + phase advance succeed. |
| F-03 | Critical | still-open | No fixed seed yields a profitable 365-day crops-only season. |
| F-04 | High | FIXED | Plant binds machine/operator or queues; no charged-but-unrun `proposed` order. |
| F-05 | High | FIXED | Spray/fert/lime/irrigate now call `maybeActivateCropWorkOrder`; args bind. |
| F-06 | High | still-open | `scheduleHaulBooking` is not registered (`UNKNOWN_TOOL`). |
| F-07 | High | still-open | `dry_run` bypasses phase gating and mutates real state on crop tools. |
| F-08 | High | FIXED | `sell_spot` prices from the lot's settled value/grade; caller prices cannot mint revenue. |
| F-09 | High | FIXED | `GRADE_DISCOUNTS` covers emitted grades with a safe default discount. |
| F-10 | High | still-open | `ELEVATOR_REJECTED` omits `manage_storage`/`dry_batch` recovery hint. |
| F-11 | Medium-High | still-open | `get_input_market` is a no-arg calculator returning `available: 0`. |
| F-12 | Medium-High | FIXED | Fallback schemas merge `COMMON_TOOL_ARG_KEYS`; status tools expose `fieldId`. |
| F-13 | Medium | FIXED | `start_work_order` rejects effect-bearing ops without `effectData`. |
| F-14 | Medium | still-open | `standard` still honours non-herd livestock-detail overrides (comparability; out-of-scope). |
| F-15 | Medium | still-open | `realism_v1` catalog wires `supplyShocks` physics beyond the documented spatial/cohort scope. |
| F-16 | Low | FIXED | Docs now name the live grade path; residual duplicate alias noted in N-05. |
| F-17 | Low | still-open | Generated crop schemas remain broad; validation asymmetry is cosmetic now. |
| F-18 | Low | still-open | Dead/duplicate helpers remain (hygiene only). |
| F-19 | Info | n-a | Verified working: orientation reads, `pendingInputs`, work-order settlement, 1460-tick clock. |
| N-01 | High | still-open (NEW) | `scripted.ts` never dries/hauls; grain sale rejected (`rejectedCropLots: 1`) on seed 1. |
| N-02 | Medium | still-open (NEW) | `drying.ts#dryGrainLot` does not regrade after moisture change. |
| N-03 | Medium | still-open (NEW) | `autoResumeDecision`/`autoResumePlan` never called by the scheduler; no resume tool. |
| N-04 | Medium | still-open (NEW) | `record_farm_plan` forbids re-filing for the year, so variance cannot re-baseline. |
| N-05 | Low | still-open (NEW) | Duplicate `gradeDiscountCents` alias; `get_advice`/`executeCommand` unwired. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — field/weather/capacity reads, observation opportunities, input-price view.
- [stage-2-acquisition.md](stage-2-acquisition.md) — `order_input`, same-day orders, `pendingInputs`, supplier shocks.
- [stage-3-work-orders.md](stage-3-work-orders.md) — create → activate → schedule → settle; activation binding; irrigation crash; effectless orders.
- [stage-4-tending.md](stage-4-tending.md) — scouting, soil tests, spray/label/REI, weather windows, water ops, tillage.
- [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md) — yield/grade/moisture → lots, drying, storage, settlement-to-cash.
- [stage-6-marketing.md](stage-6-marketing.md) — `sell_spot`, elevator settlement, contracts, haul, crop-product redirect.
- [stage-7-profit.md](stage-7-profit.md) — measured fixed-seed margins and calibration gap.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and per-v1-finding status.

## Severity legend

- **Critical** — terminates the run or makes any profitable season impossible; blocks the persona outright.
- **High** — silently destroys value, mutates state when it should not, or exposes a documented action as unreachable.
- **Medium** — degraded information, comparability, or recovery path; workarounds exist.
- **Low** — hygiene, dead code, or cosmetic schema/doc drift; no functional block.
- **Info (n-a)** — verified working behaviour; no fix required.
