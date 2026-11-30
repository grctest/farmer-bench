# Stage 2 — Power (resilient-power farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`buy_automation assetKind=generator_auto_transfer`, `report_grid_outage`, `refuel_generator`: scale/cash gates, bounded outage days, automatic-transfer prerequisites, load coverage, nightly fuel burn, ledger cost, low-reserve recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Outage/refuel/buy actions registered once in operations/automation registries. | source-verified |
| Reachable | Integer days 1..MAX_OUTAGE_DAYS enforced (`:174`); cash/scale gates in `buyAutomationAsset`. | source-verified |
| Executed | `reportGridOutage:167` persists grid-down state; `advancePowerNight:232` burns fuel and posts cost. | source-verified |
| Effective | `powerAvailable:155` checks generatorUsable plus installed load coverage; M-39-1 gate and L-39-2 cause remain. | source-verified |
| Observable/recoverable | Status discloses enabling tool; low reserve alert via observation. | source-verified |
| Settled/durable | Bounded outage days, fuel/cash integers; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Repeated outage bounded and recoverable; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `report_grid_outage(days, cause?)`, `refuel_generator`, `buy_automation(assetKind=generator_auto_transfer)`.
- **Registration/availability:** `operations.ts` actions; `TOOL_REGISTRY:579`, `availableToolsForState:715`.
- **Handler:** operations tool handlers.
- **Engine mutation:** `reportGridOutage:167` writes `gridUp:false`, `outageDaysRemaining`, `cause` (verbatim at `:191` — L-39-2); `advancePowerNight:232` posts nightly fuel cost.
- **Scheduler/Night caller:** Night power advance consumes the outage.
- **Persisted state/invariants:** power state; `assertStateInvariants:115`.
- **Observation/alert:** `get_power_status:1001`; `buildObservation:2702`.
- **Ledger/NAV:** fuel/generator cash postings through `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/power-system.ts:124,155,167,191,232`; `src/farmbench/tools/registry/operations.ts:1001,1026`.

## Positive path
Buy generator, report a 3-day outage, refuel; assert load carries through all three nights with one cost per night.

## Negative / guard path
Report day 0 or > MAX_OUTAGE_DAYS; assert `VALIDATION_ERROR`. Known gap: a fuelled switch without installed asset is rejected by `generatorUsable` (M-39-1); arbitrary `cause` persists verbatim (L-39-2).

## Findings raised in this stage
M-39-1 (Medium), L-39-2 (Low).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-39-1, L-39-2 remain open in current source. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
