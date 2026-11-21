# Crops-only farmer — agentic readiness audit (v3)

## Scope

This folder audits whether a **strictly crops-only** agent can run a full 365-day season end-to-end through FarmBench's public tool surface. The persona plants, tends, harvests, stores, dries, hauls, and sells crops; it never buys livestock, hires out animals, collects eggs/milk/honey, or uses bee/orchard/greenhouse/processing tools. Hired labour is considered only as a scheduler capacity input. Home life and post-death succession are out of scope (`prompts/03-crops-only-farmer.md` §5).

This is a **fresh re-analysis** of the current tree, not a copy of `agent-readiness/crops-only-farmer/` (v1) or `agent-readiness-v2/crops-only-farmer/` (v2). Every claim was re-derived from current source and current fixed-seed probes.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crops`, `lat.md/crop-operations`, `lat.md/scheduler`, `lat.md/machinery-labor`, `lat.md/land-water`, `lat.md/weather`, `lat.md/marketing-channels`, `lat.md/events-markets`, `lat.md/enterprise-economics`, `lat.md/tool-catalog`, `lat.md/tool-domains`, `lat.md/nutrient-herd-detail`, `lat.md/tools`, `lat.md/agent-readiness`, `lat.md/validity-evidence`.
- Read the v1 and v2 audit folders for reference only; every cited source line/symbol was re-checked against the current tree.
- Ran fixed-seed (`1`) dispatcher probes through `createRun` → `createSession` → `invokeTool`, plus `listTools()` and the built-in 365-day drivers. No live model provider was used.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`; all cited lines were verified in the current files.
- Wrote documents only; no source, `lat.md/`, or other folders were modified.

## Fresh bottom line

The crops-only loop is **substantially more wired than at v2, but still not end-to-end playable or profitable**. Most v2 crash/advisory findings have been fixed in the current tree and were re-verified here: irrigation no longer kills the run, `dry_run` is gated, the scripted driver now dries and hauls its grain, drying regrades lots, paused-order auto-resume is wired to the scheduler and exposed through a tool, and catalog-backed systems (including supply shocks) are gated behind `realism_v1` so `standard` runs stay comparability-frozen.

What still breaks **now**:

1. **No profitable season (still-open, Critical).** Seed 1: `noop_loop` **−$54,079.87**, `crops_only` **−$90,418.78**, `scripted_farm_year` **−$56,345.94**, all 1460 ticks, `outcome:"completed"`. Fixed obligations exceed one 40-acre field's margin; this needs external economic calibration, not a local constant.
2. **NEW run-terminating crash on a documented action (N-06, High).** `record_farm_plan` with `amend:true` returns `OK` but appends a second plan for the same year; the next phase tick throws `TypeError: farm plan FARMPLAN-0-2 is invalid` (`invariants-extra.ts:1325`). Probe-confirmed. The v2 "plan re-baselining" fix introduced this regression.
3. **`get_input_market` is still a no-arg calculator** returning `{available:0, discountCents:0}` (`markets.ts:1620-1642`); an agent cannot see per-product prices/suppliers from it.
4. **`scheduleHaulBooking` is still not a registered tool**, though the capability is now reachable via `haul_load`, `schedule_delivery`, and `sell_spot` with `scheduleHaul:true` (the scripted driver uses the latter). Downgraded to advisory.
5. **Comparability:** explicit `standard` + `livestockDetail:'individual'` still crashes at tick 2 (`herd H-001 animal H-001-A0001 is invalid`). Out of the crops-only persona's scope but it breaks the documented "standard hashes unchanged" guarantee.
6. **Residual advisory gaps:** `get_crop_guide` does not surface field-specific predicted harvest moisture early enough to plan drying; generated crop schemas remain broad; dead aliases remain.

Cross-cutting facts re-verified: 4 phases × 365 days = 1460 ticks; orientations (`get_field_status`, `get_crop_guide`, `get_action_capacity`, `pendingInputs`), `order_input` delivery scheduling, plant/harvest work-order settlement, and the `sell_product` crop redirect all work on seed 1.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | Irrigation no longer crashes the next tick; `normalizeWater` writes both date fields (probe-confirmed). |
| F-02 | Critical | FIXED | Same-day input orders use `uniqueNoticeId`; two orders + phase advance succeed (probe-confirmed). |
| F-03 | Critical | still-open | No fixed seed yields a positive 365-day crops-only margin (seed 1: −$90,418.78). |
| F-04 | High | FIXED | Plant work orders bind a runnable machine/operator or queue; no charged-but-unrun proposal. |
| F-05 | High | FIXED | Spray/fert/lime/irrigate honour `machine_id`/`operator` via `maybeActivateCropWorkOrder`. |
| F-06 | High | still-open (advisory) | `scheduleHaulBooking` still not registered; `haul_load`/`schedule_delivery`/`sell_spot scheduleHaul` cover the capability. |
| F-07 | High | FIXED | `dry_run` gated at dispatcher; field_work/scheduler wrapped; inputs preview rejected (probe-confirmed). |
| F-08 | High | FIXED | Settled lot value/grade reaches cash through `settledLotPriceCents`. |
| F-09 | High | FIXED | Grade table covers emitted grades with a safe default discount. |
| F-10 | High | FIXED (residual) | `ELEVATOR_REJECTED` now carries a drying recovery hint; guide still lacks per-field harvest-moisture forecast. |
| F-11 | Medium-High | still-open | `get_input_market` is a no-arg calculator returning `available: 0`. |
| F-12 | Medium-High | FIXED | Fallback schemas merge `COMMON_TOOL_ARG_KEYS`; status tools expose real args. |
| F-13 | Medium | FIXED | `start_work_order` rejects effectless `irrigate_run` without `effectData`. |
| F-14 | Medium | still-open | Explicit `standard` + non-herd livestock detail still crashes at tick 2 (comparability; out of persona scope). |
| F-15 | Medium | FIXED | Catalog systems (equipment/supplyShocks/ecosystem) gated behind `realism_v1`. |
| F-16 | Low | FIXED | Docs name the live grade-settlement path. |
| F-17 | Low | still-open | Generated crop schemas remain broad (cosmetic). |
| F-18 | Low | still-open | Dead/duplicate helpers remain (hygiene). |
| F-19 | Info | n-a | Verified working: orientation reads, `pendingInputs`, work-order settlement, `sell_product` redirect, 1460-tick clock. |
| N-01 | High | FIXED | Scripted driver now dries + hauls; seed 1 `choresRejected: 0`, no rejected crop lots. |
| N-02 | Medium | FIXED | `dryGrainLot` regrades via `grainGradeAfterDrying`. |
| N-03 | Medium | FIXED | `autoResumePlan` wired into the night scheduler; `resume_work_order` tool registered. |
| N-04 | Medium | REGRESSED | Plan re-baselining added but now crashes — see N-06. |
| N-05 | Low | still-open | Duplicate `gradeDiscountCents` alias remains. |
| N-06 | High | NEW | `record_farm_plan amend:true` appends a same-year plan and crashes the next tick (probe-confirmed). |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — field/soil/weather/capacity reads, `pendingInputs`, opportunities, input-price view.
- [stage-2-acquisition.md](stage-2-acquisition.md) — `order_input`, same-day orders, supplier shocks, `pendingInputs`.
- [stage-3-work-orders.md](stage-3-work-orders.md) — create → activate → schedule → settle; binding, irrigation, effectless orders, resume.
- [stage-4-tending.md](stage-4-tending.md) — scouting, soil tests, spray/label/REI, weather windows, water ops, tillage, farm plan.
- [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md) — yield/grade/moisture → lots, drying (incl. regrade), storage, settlement-to-cash.
- [stage-6-marketing.md](stage-6-marketing.md) — `sell_spot`, `settle_elevator`, contracts, limit orders, haul, crop-product redirect.
- [stage-7-profit.md](stage-7-profit.md) — measured fixed-seed margins and the calibration gap.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, current status of every v1/v2 finding, and NEW findings.

## Severity legend

- **Critical** — terminates the run or makes any profitable season impossible; blocks the persona outright.
- **High** — silently destroys value, mutates state when it should not, crashes on a documented action, or exposes a documented action as unreachable.
- **Medium** — degraded information, comparability, or recovery path; a workaround exists.
- **Low** — hygiene, dead code, or cosmetic schema/doc drift; no functional block.
- **Info (n-a)** — verified working behaviour; no fix required.
