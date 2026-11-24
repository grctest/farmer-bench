# Findings and fixes — crops-only farmer (v4)

Severity-ranked with exact file/symbol fixes. Every v3 finding marked `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual was re-opened against current source. No probe was run in v4 — claims are "source-verified, runtime not re-probed". v3 IDs retained; **status is v4 status**.

Severity: **Critical** terminates a run / blocks profit; **High** crashes on a documented action or silently destroys value; **Medium** degraded info/comparability/recovery; **Low** hygiene/cosmetic; **Info** verified working. Status: **FIXED**, **PARTIAL** (sub-item fixed, outcome short — seed 1 unprofitable), **still-open**, **NEW**, **REGRESSED**.

---

## F-11 — Medium-High — still-open — `get_input_market` is a no-arg calculator

**Evidence.** `src/farmbench/tools/registry/markets.ts:1208-1229` returns `{available, discountCents}` from defaulted numeric args; no catalog/inventory backfill. **Exact fix.** Backfill from `catalog.products.products` plus live inventory/scheduled orders to return per-product price, supplier, unit, stock and ETA; keep the calculator as `quote_bulk_discount`.

## F-06 — High — still-open (advisory) — `scheduleHaulBooking` unregistered

**Evidence.** Helper at `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking:299`; no `schedule_haul_booking` tool entry. Capability reachable via `haul_load`, `schedule_delivery`, `sell_spot scheduleHaul:true`. **Exact fix.** Register a tool entry in `logisticsToolEntries`, or amend prompt/`lat.md/marketing-channels#Elevator and freight` to name the supported tools.

## F-14 — Medium — still-open — `standard` accepts non-herd livestock detail

**Evidence.** `src/farmbench/engine/run-config.ts#resolveLivestockDetail:157-170` returns any valid override under `standard` (comment acknowledges "behavior same"), so `createRun({rulesetId:'standard', livestockDetail:'individual'})` can hit the invalid-animal invariant at tick 2. Out of persona scope but breaks comparability. **Exact fix.** Reject non-herd detail for `standard` in `resolveRunConfig`, or exclude `runConfig` from hashed state deterministically.

## F-10 — High — still-open (residual) — no early harvest-moisture guidance

**Evidence.** `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:24` exists but is not called by `get_crop_guide`/`get_field_status`. Core elevator-rejection hint (`src/farmbench/tools/registry/markets.ts`, `enablingTool: 'manage_storage'`) is fixed. **Exact fix.** Surface `predictedHarvestMoisturePct` in the guide/status payloads.

## F-17 / F-18 / N-05 — Low — still-open — hygiene

**Evidence.** Generated crop schemas still merge ~100+ keys (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`); duplicate `gradeDiscountCents` (`src/farmbench/engine/elevator.ts`) and `dryGrainBatch`/`dryBatch` aliases (`src/farmbench/engine/drying.ts`); `src/farmbench/engine/commands.ts#executeCommand` has no live dispatcher caller (intentional for advice). **Fix.** Generate per-handler key sets, remove dead aliases after checking `api-manifest.json`, leave `executeCommand` advisory.

## N-06 — High — FIXED — farm-plan amend no longer crashes

**Evidence.** `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94-156` builds `revision`/`supersedes` chains and requires a prior plan for `amend:true`; `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState:1314-1368` now tracks `currentByYear` and `supersededTargets`, requiring exactly one un-superseded plan per year with revision continuity (`:1343-1366`). The v3 next-tick `TypeError: farm plan FARMPLAN-0-2 is invalid` path is closed at source level. **Fix:** none; keep a file → amend → `end_phase` regression asserting variance reflects the amendment.

## F-03 — Critical — PARTIAL — benchmark profitability flags verified; seed 1 unprofitable

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 `profitable: false`). `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, not when a seed is unprofitable. `lat.md/validity-evidence.md` and `README.md:3` now record seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Crop-pure driver margin not re-probed and no crop-specific band exists — the reason for PARTIAL.

## Fixed paths preserved (v3 FIXED, spot-re-verified)

F-01 `normalizeWater` (both date fields); F-02 `uniqueNoticeId:149`; F-04 `requireRunnable` binding in `registry-work-order-planting.ts`; F-05 `maybeActivateCropWorkOrder`; F-07 `dry_run` gate (`src/farmbench/runner/dispatcher.ts`); F-08 `settledLotPriceCents`; F-09 `GRADE_DISCOUNTS`; F-12 fallback schemas; F-13 effectless `irrigate_run` rejection; F-15 `catalogSystemOptions` realism gate; F-16 live grade path in docs; N-01 scripted dry+haul; N-02 `dryGrainLot` regrade; N-03 auto-resume in scheduler + `resume_work_order`.

## v3 findings now closed or downgraded by applied fixes

- **N-06 (NEW) / N-04 (REGRESSED)** — plan-amendment invariant reconciliation in `farm-plan.ts:94` + `invariants-extra.ts:1314`.
- **F-03 (publication half only)** — corrected `lat.md/validity-evidence.md`/`README.md:3` and bidirectional flag checks; the finding stays **PARTIAL** because seed 1 remains unprofitable and no crop-specific band exists.
- No other crops-only still-open finding was closed.

## Recommended fix order

1. F-11 (catalog-backed input market) and F-06 (haul tool) — agent-facing discovery.
2. F-14 (standard comparability), F-10 residual (moisture forecast).
3. F-17/F-18/N-05 hygiene.
4. Preserve N-06/N-04 and all FIXED paths with regressions; do not reintroduce the plan-amend crash.
