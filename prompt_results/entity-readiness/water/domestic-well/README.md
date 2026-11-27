# Domestic well (`domestic_well`) — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, deterministic selection, priced rights, all seven feasibility codes, 1,440-min/day capacity math, stage weights, tariff carry-through, frost/winterisation/burst hazards, drainage interaction and once-only settlement are wired. Gaps: the setback efficacy gate has no producer for its optional distance inputs, and the right's NAV residual is unrelated to its purchase price. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; source-derived arithmetic only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: default farm with one irrigated field, horizon 365 days / 1460 ticks. **No dispatcher probe, `bun test`, full check chain or live provider was run.**
- **source-verified** current `src/farmbench`; **committed-artifact** design docs; **runtime-probed** none; **historical** prior audits not used for status.

## Verified core loop (source-verified)

- Catalog: `catalog/data/water/water.json:5–14` — 150 LPM, 25 ML/yr, 92% reliability, 1.8 kWh/ML, 12¢/kWh. `parseWaterCatalog` duplicate-id guard (`catalog/water.ts:17–33`); `waterSourceReliableFlowLpm` clamps reliability to [0,1] (line 49–57); well drought cut `1 − 0.25·severity` (line 74).
- `buy_water_right` (`tools/registry/water.ts:208–400`) derives price from `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`, caps years, checks cash, rejects zero drought capacity, carries the catalog tariff into `right.energyCostCentsPerKwh` (lines 334–343), and ignores caller energy-price keys. ids `WR-<fieldId>` / `WELL-<fieldId>` (`engine/water-rights.ts:209–261`, expiry `year + max(1, years)`).
- Feasibility: `checkIrrigationFeasibility` (`water-rights.ts:360–489`) returns all seven documented codes; `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts:32–108`) is the live tool caller.
- Selection: `selectWaterSource` (`catalog/water.ts:118–151`) filters by annual limit, drought availability > 0 and daily capacity, then sorts by cost/reliability/id; `get_water_status` (`tools/registry/water.ts:103–203`) publishes availability, capacity, tariff and recommendation.
- Volume/energy/stage: `irrigationVolumeLitres` (4,046.8564224 L/acre-mm), `wellCapacityMm` (1,440 × condition × (1−0.25·drought)), `irrigationEnergyCostCents`, `irrigationStageWeight` — `water-rights.ts:492–567`.
- Hazards: `WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`, `frostPlantingGate` (0.65/0.3 risk), `frostProtectionOutcome` (18,000¢, lift 0.35/0.2), `burstPipeOutcome` (65,000¢, 21 days), `repair_burst_pipe` posts once (`tools/registry/infrastructure.ts:542–625`). Winterisation costs 6,000¢ via `registry-work-orders.ts:1922–1949`; `applyWinteriseCompletion` has live callers at `crop-completion.ts:2668` and `registry-work-orders.ts:1993`.
- `advanceWaterOpsNight` live at `engine/labor-system.ts:699`; `frostGuardActiveOn` live at `water-operations.ts:339` and `tools/registry/water-operations.ts:215`.
- `fieldWaterBudgetView` **has** a live caller at `tools/registry/observability.ts:560` (prompt's "no caller" note is stale); `yield.ts#waterStressFactor` is advisory only (public barrels), while `soil.ts` water stress reaches yield through the live crop path.
- NAV: `computeNav.waterRights = acres × 1,000¢` (`engine/scoring.ts#waterRightCapitalCents:242–245`).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| DW-01 | Medium | Setback efficacy gate is consumed at settlement but its three distance inputs have no producer on the irrigation path |
| DW-02 | Medium | Right NAV residual (1,000¢/acre) is unrelated to the catalog purchase price |
| DW-03 | Low | Prompt's `fieldWaterBudgetView` "no live caller" note is stale |
| DW-04 | Low | Prompt's `applyWinteriseCompletion` "integration-owned" note is stale |

## Stage documents

The 12 existing stage files (`stage-01-identity-catalog.md` … `stage-12-profit-invariants-repeatability.md`) contain per-stage evidence matrices and complete traces. **Current-source corrections in `findings-and-fixes.md` override stale claims in those stage documents** (notably any "no caller" claim for `fieldWaterBudgetView`/`applyWinteriseCompletion` and any "selection recommends undeliverable source" claim). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
