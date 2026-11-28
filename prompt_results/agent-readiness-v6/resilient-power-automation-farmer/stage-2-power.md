# Stage 2 — Power

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`buy_automation assetKind=generator_auto_transfer`, `report_grid_outage`, `refuel_generator`; scale/cash gates, outage bounds, transfer prerequisites, load coverage, nightly burn, ledger cost, low-reserve recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | power tools registered once; asset kind in fallback. | source-verified |
| Reachable | outage bounded 1..MAX_OUTAGE_DAYS; purchase scale/cash gated. | source-verified |
| Executed | `reportGridOutage`/`advancePowerNight` mutate and post fuel. | source-verified |
| Effective | load-based fuel burn; `generatorUsable` gate remains. | source-verified — M-39-1 |
| Observable/recoverable | low-reserve alert + enabling tool; `VALIDATION_ERROR` specific. | source-verified |
| Settled/durable | fuel/cost arithmetic shared by alert and ledger. | source-verified |
| Repeatable/economical | repeated outages burn once per night; cause unvalidated. | source-verified — L-39-2 |

## Complete trace
- **Tool/action and schema:** `buy_automation`, `report_grid_outage`, `refuel_generator`.
- **Handler:** `operations.ts` entries → `power-system.ts#reportGridOutage:167` / `#advancePowerNight:232`.
- **Engine mutation:** sets `gridUp:false`, `outageDaysRemaining`, `cause`; burns `generatorNightFuelLitres`.
- **Scheduler/Night caller:** Night power advance after rule evaluation.
- **Persisted state/invariants:** integer fuel/cost postings.
- **Observation/alert:** low-reserve alert, outage alert with `enablingTool:'get_power_status'`.
- **Ledger/NAV:** `utilities` debit / `cash` credit per carried night.
- Exact symbols: src/farmbench/engine/power-system.ts#reportGridOutage:167 / #generatorUsable:124 / #generatorNightFuelLitres:218 / #advancePowerNight:232.

## Positive path
Report a bounded outage with a fuelled installed switch; assert power carries and one fuel posting per night.

## Negative / guard path
Report an outage with a fuel-only seam; assert `generatorUsable` false and status names the missing asset (M-39-1); invalidate cause (L-39-2).

## Findings raised in this stage
M-39-1 (Medium), L-39-2 (Low).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
