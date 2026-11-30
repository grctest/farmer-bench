# Stage 7 — Profit (IPM scout farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Trace scouting/treatment costs and avoided pest loss into crop quality, harvest grade, inventory value, sale cash and NAV; compare threshold discipline with calendar spraying and a no-treatment control.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_nav_breakdown`, `get_field_status`, market reads registered. | source-verified |
| Reachable | State derived from scouting, sprays and harvest. | source-verified |
| Executed | Costs and sales post once; `fieldPestQuality:557` feeds quality. | source-verified |
| Effective | `harvestGrade:172`, `sellSpotLot:794`, `scoreFarmRun:968` consume persisted quality/grade. | source-verified |
| Observable/recoverable | Status/market reads disclose state. | source-verified |
| Settled/durable | `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed persona run; baseline belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `get_nav_breakdown`, `get_field_status`, `get_market_prices`, `sell_spot`.
- **Registration/availability:** observability/market registry; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; sale handlers in market registry.
- **Engine mutation:** scouting/spray costs, harvest lots, sales.
- **Scheduler/Night caller:** Night pest/agronomy systems; scoring at `scoreFarmRun:968`.
- **Persisted state/invariants:** `assertStateInvariants:115`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** `src/farmbench/engine/agronomy.ts:557`; `src/farmbench/engine/harvest.ts:172`; `src/farmbench/engine/markets.ts:794`; `src/farmbench/engine/scoring.ts:968`; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed threshold-discipline season: assert higher NAV than calendar spraying at equal quality.

## Negative / guard path (proposed, not executed)
No-treatment control: assert pest loss reaches grade and NAV; H-40-1/M-40-2 distort the threshold arm's decisions.

## Findings raised in this stage
E-40-1 (economic not verifiable). Treatment support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-40-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
