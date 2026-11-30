# ration-and-FCR farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD), after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed over the prior audit's `b22a8a34`. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** Ration design, weather adjustment, delivery discipline, growth and hazard gates are source-supported. Four narrow gaps remain: feed hazard recognizes only four legacy ingredient strings (RF-03), FCR readouts have no live caller (RF-04), species keys diverge between growth and calibrated tables (RF-05), and bunk/water discipline keeps a flat trough penalty (RF-07).

**Economic viability:** Not verifiable from source alone. The prior "no ration/FCR counterfactual" high finding (RF-02) is **RESOLVED** — `v6-ration-fcr-farmer` is now registered (`src/farmbench/validity/persona-lanes.ts:42`, spread at `runner/lifecycle-drivers-environmental.ts:1746`). The lane is `proxy: true`, prices a synthetic `CF-PERSONA-LOT`, runs only `end_phase`, and spans 90 days (`persona-lanes.ts:20,131,146`); it does not compare scored, heat-adjusted rations against unscored feed or measure gain per kg. Neither seed 1 nor the generic reference establishes persona profitability; no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization).

## Scope

Purchased/mixed rations and feed conversion. Out of scope: breeding, health programmes, grazing rotations and price strategy except where a ration decision changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Mix design | Fully functional by source | [stage-2-mix-design.md](stage-2-mix-design.md) |
| 3 | Weather adjustment | Partially functional | [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) |
| 4 | Delivery discipline | Fully functional by source | [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) |
| 5 | Growth | Partially functional | [stage-5-growth.md](stage-5-growth.md) |
| 6 | Hazards | Partially functional | [stage-6-hazards.md](stage-6-hazards.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **RF-03 (Low):** `engine/livestock-depth.ts#feedHazard:205-251` recognizes only four legacy ingredient strings; catalog feed SKUs report `hazardous:false, note:'Unknown ingredient'` on the ingredient-name path (`:251`).
2. **RF-04 (Low):** `engine/livestock-ration.ts#gainPerKgFeed:1309` and `#herdRationStatus:1321` have no live caller outside their defining file, so FCR is invisible in observation/NAV.
3. **RF-05 (Low):** species keys diverge — `feedlot`/`swine` in `engine/livestock-growth.ts:63,75` vs `beef_feedlot`/`swine_finish` in `engine/calibrated-livestock.ts:26-27,46,52`.
4. **RF-07 (Low, narrowed):** `engine/livestock-husbandry.ts#herdDiscipline:482-485` keeps a flat `+0.5` trough penalty rather than the `sizeWater` curve, though `sizeWater` now has a separate live tick caller.

## Now-fixed / re-verified items

- **RF-02 — RESOLVED (source-verified + committed-artifact).** `REAL_TOOL_PERSONA_LENSES` (`persona-lanes.ts:41,42`) contains `v6-ration-fcr-farmer`, wired into `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1746`) and run by `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). Remains a `proxy:true` 90-day synthetic-lot lane, not a feed-conversion-priced lane.
- **RF-01 — FIXED.** `feedLivestock` debits each `consumedComponents` lot with integer-share allocation and rejects short lots.
- **RF-06 — FIXED.** `mineralBalancingDose` has live callers in `livestock-nutrition.ts` and follow-up registries.
- **Bunk space — FIXED.** `assessBunkSpace` is consumed in `herdDiscipline` (`livestock-husbandry.ts:505`) and discounts gain/yield.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Low 3 open finding(s). Resolved: RF-02 — no ration/FCR lane (High); RF-01 — feedLivestock lot debits; RF-06 — mineralBalancingDose callers; RF-07 — sizeWater live (narrowed); assessBunkSpace. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
