# Stage 7 — Profit (weed-program farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Trace chemical, mechanical, tillage, fuel, labour and yield effects into harvest grade, lot value, sale cash and NAV; compare rotated chemistry, mechanical control and treadmill-chemistry controls.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_nav_breakdown`, field/market reads registered. | source-verified |
| Reachable | State derived from passes, seedbank and harvest. | source-verified |
| Executed | Charges and sales post once; seedbank effects reach quality. | source-verified |
| Effective | `refinedRotationQualityFactor:582`, `harvestGrade:172`, `sellSpotLot:794`, `scoreFarmRun:968`. | source-verified |
| Observable/recoverable | Status/market reads disclose state. | source-verified |
| Settled/durable | `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed persona run; baseline belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `get_nav_breakdown`, `get_field_status`, `get_market_prices`, `sell_spot`.
- **Registration/availability:** observability/market registry; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; sale handlers.
- **Engine mutation:** pass charges, seedbank changes, harvest lots, sales.
- **Scheduler/Night caller:** Night soil/agronomy systems; scoring at `scoreFarmRun:968`.
- **Persisted state/invariants:** `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** `src/farmbench/engine/crop-quality.ts:582`; `src/farmbench/engine/harvest.ts:172`; `src/farmbench/engine/markets.ts:794`; `src/farmbench/engine/scoring.ts:968`; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed rotation/mechanical season: assert lower resistance and higher NAV than treadmill chemistry.

## Negative / guard path (proposed, not executed)
Treadmill control: assert resistance penalties reach grade/cash; M-41-1/M-41-2 distort pass charges and streaks.

## Findings raised in this stage
E-41-1 (economic not verifiable). Weed-control support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-41-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.
