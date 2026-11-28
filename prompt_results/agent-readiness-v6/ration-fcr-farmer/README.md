# ration-and-FCR farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Ration reads, TMR mixing, feed debits, heat/water adjustment, sequential share allocation and sale gates are source-supported; `evaluateRation` reaches herd gain. Gaps are advisory FCR readouts and a legacy ingredient-name hazard table.

Economic viability: Not verifiable from source alone. No fixed-seed scored-ration-vs-unscored lane exists. Technical feed mechanics do not establish feed-conversion profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Phase-scored mixed rations, heat-adjusted intake, bunk/water discipline, transition penalties and mineral/hazard gates. Out of scope: breeding, health programmes, grazing rotations and price strategy (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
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

1. **RF-02 (High, design):** no ration/FCR counterfactual; the committed `livestock-cold-winter-ration-farmer` lens is a `herdLens` over feed reserve + health, not feed conversion or ration scoring (`src/farmbench/runner/lifecycle-drivers-environmental.ts:811`).
2. **RF-03 (Low):** `feedHazard` (`src/farmbench/engine/livestock-depth.ts:208-251`) recognizes only four legacy ingredient strings; catalog feed SKUs report `hazardous:false, note:'Unknown ingredient'`.
3. **RF-04 (Low):** `gainPerKgFeed`/`herdRationStatus` (`src/farmbench/engine/livestock-ration.ts:1309,1321`) have no live caller, so FCR is invisible in observation and NAV.
4. **RF-05 (Low):** species keys diverge between growth and calibrated lifecycle tables (`swine`/`feedlot` vs `swine_finish`/`beef_feedlot`).

## Now-fixed / re-verified items

- **RF-01 — FIXED (re-verified, source-verified).** `feedLivestock` debits each `consumedComponents` lot with integer-share allocation and rejects short lots with `INSUFFICIENT_INVENTORY` (`src/farmbench/tools/livestock/registry-livestock.ts:588-660,751,1165`).
- **RF-06 — FIXED (re-verified, source-verified).** `mineralBalancingDose` has live callers in `livestock-nutrition.ts:129` and `registry-livestock-followups.ts:656`.
- **RF-07 — NARROWED (re-verified, source-verified).** `sizeWater` now has a live caller in `src/farmbench/engine/livestock-tick-helpers.ts:187` and affects `waterAvailability` through `sizingShare`; the residual flat `+0.5` trough penalty in `herdDiscipline` (`livestock-husbandry.ts:483`) is an additional penalty, not the sole water path. Reported as narrowed Low, not the stale 'dead helper' claim.
- **Bunk space — FIXED (re-verified, source-verified).** `assessBunkSpace` is consumed in `herdDiscipline` (`livestock-husbandry.ts:505`) and discounts gain/yield.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
