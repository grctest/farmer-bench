# Frost protection, winterisation and burst pipe — current-source re-audit
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: WF-01 — High: Caller-understated acres buy a full-field right at a discounted price; WF-03 — Medium: Missing or expired right at irrigation completion silently no-ops; WF-04 — Medium: Null source recommendation has no reason or enabling tool; WF-05 — Medium: `get_water_status` omits winterisation and burst state; WF-06 — Low: Energy tariff is locked into the right at purchase; WF-07 — Low: Reclaimed-water drought branch is unreachable in the shipped catalog; +2 more

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog-backed source/right, exact feasibility codes, capacity/drought/energy math, hazards and once-only settlement are live; the gaps below remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe was authorized; README/CHANGELOG baselines are `committed-artifact`, not a per-entity margin. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Entity under audit

the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Live sources: `catalog/data/water/water.json`, `catalog/water.ts#selectWaterSource`, `engine/water-rights.ts#acquireWaterRight` / `#checkIrrigationFeasibility` / `#applyIrrigateCompletion`, `tools/registry/water.ts#buy_water_right` / `#get_water_status`, `engine/water-operations.ts#advanceWaterOpsNight`, `engine/scoring.ts#waterRightCapitalCents`. Focus: one cold-season hazard cycle: the ≤0 °C stand risk, the 18,000¢ frost lift, day-280 close-out, the 65,000¢/21-day burst and the repair-only gate.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| WF-01 | High | Caller-understated acres buy a full-field right at a discounted price |
| WF-02 | Medium | Setback gate is live but its three distance inputs have no producer |
| WF-03 | Medium | Missing or expired right at irrigation completion silently no-ops |

## Now-fixed / resolved

Prior WA-01/RS-01 ("burst pipe not an upfront feasibility rejection") is resolved: `checkIrrigationFeasibility` now returns `PIPE_BURST_ACTIVE` before all other gates. The prompt's "no production caller" claims for `frostGuardActiveOn` and `fieldWaterBudgetView` are false in current source; `applyWinteriseCompletion`, capacity-clamp disclosure and caller-override guards are live. See `findings-and-fixes.md`.

## Stage index

Files: [01 identity](stage-01-identity-catalog.md), [02 right/cost](stage-02-right-acquisition-cost.md), [03 feasibility](stage-03-feasibility-gates.md), [04 selection/drought](stage-04-source-selection-drought.md), [05 volume/energy](stage-05-volume-energy-stage-weights.md), [06 yield/uniformity](stage-06-yield-effect-uniformity.md), [07 frost/winter/burst](stage-07-frost-winterisation-burst.md), [08 setbacks](stage-08-setbacks-environmental.md), [09 drainage](stage-09-drainage-interaction.md), [10 observation](stage-10-observation-alerts.md), [11 ledger/NAV](stage-11-ledger-nav-settlement.md), [12 profit](stage-12-profit-invariants-repeatability.md). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

| # | Stage | Bottom line |
|---|---|---|
| 1 | Identity, catalog and discovery | PASS |
| 2 | Right acquisition and cost | PARTIAL (WF-01, WF-06) |
| 3 | Feasibility gates | PARTIAL (WF-02, WF-03) |
| 4 | Source selection under drought | PARTIAL (WF-04, WF-07) |
| 5 | Volume, energy and stage weights | PASS |
| 6 | Yield effect and uniformity | PASS (advisory aliases noted) |
| 7 | Frost, winterisation and burst pipe | PASS |
| 8 | Setbacks and environmental gates | PARTIAL (WF-02, WF-09) |
| 9 | Drainage interaction | PARTIAL (WF-09 observation drift) |
| 10 | Observation and alerts | PARTIAL (WF-04, WF-05) |
| 11 | Ledger, NAV and settlement | PASS |
| 12 | Profit, invariants and repeatability | NOT VERIFIABLE (economics) |
