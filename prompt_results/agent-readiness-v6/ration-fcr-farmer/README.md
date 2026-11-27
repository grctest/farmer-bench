# Ration and FCR farmer — agent readiness v6

## Overall verdict

**Partially functional.** The ration loop is live: feed lots are debited per declared component, `evaluateRation` output multipliers reach `herdDiscipline` gain and health, water/bunk helpers are published, and mineral balancing has production callers. The dated one-lot/whole-ration mint finding is closed. Residual debt is advisory FCR scoreboards, catalog-blind ingredient hazards, species-key divergence, and a flat bunk/water proxy. Economic viability is **not verifiable**.

- Technical support: Partial — feed-to-gain mechanics are wired; FCR observability is thin.
- Economic result: Not verifiable — no runtime probe; only a cold-winter reserve proxy lane exists.

## Scope

Feed-efficiency nutritionist scoring mixes against phase needs, heat-adjusted intake, bunk discipline and transition penalties over 365 days. Out of scope: breeding, health programmes, grazing rotations, price strategy (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Dated reports preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; ruleset `standard` (and `realism_v1` noted); default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 4 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Mix design | Fully functional (technical) | [stage-2-mix-design.md](stage-2-mix-design.md) |
| 3 Weather adjustment | Partially functional | [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) |
| 4 Delivery discipline | Fully functional (technical) | [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) |
| 5 Growth | Partially functional | [stage-5-growth.md](stage-5-growth.md) |
| 6 Hazards | Partially functional | [stage-6-hazards.md](stage-6-hazards.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **RF-02 (High, design):** no ration/FCR counterfactual. The committed `livestock-cold-winter-ration-farmer` lens is a `herdLens` over herd feed reserve + health, not feed conversion or ration scoring.
- **RF-03 (Low):** `feedHazard` recognizes only four legacy ingredient strings; catalog feed SKUs return `hazardous:false, note:'Unknown ingredient'` on the ingredient-name path.
- **RF-04 (Low):** `gainPerKgFeed`/`herdRationStatus` have no production consumer, so FCR is invisible in observation and NAV even though `evaluateRation` itself reaches gain.
- **RF-05 (Low):** species keys diverge (`swine`/`feedlot` vs `swine_finish`/`beef_feedlot`) between growth and calibrated lifecycle tables.
- **RF-07 (Low):** bunk/water discipline is reduced to a flat `+0.5` health penalty rather than the published `sizeWater` curve.

## Closed since the dated prior report (source-verified)

- RF-01: `feedLivestock` now debits each declared component lot with sequential share allocation, emits `consumedComponents`, and rejects `INSUFFICIENT_INVENTORY` instead of debiting one lot for a whole ration (`src/farmbench/tools/livestock/registry-livestock.ts:588-660,751`).
- RF-06: `mineralBalancingDose` has live callers at `src/farmbench/engine/livestock-nutrition.ts:129` and `src/farmbench/tools/livestock/registry-livestock-followups.ts:656`.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
