# Stage 6 — Failure drills (resilient-power farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, irrigation/housing tools: failed wells/pumps block irrigation, failed barns reduce housing, failed bins/silos raise Night shrink, repairs restore the blocked seam.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `inspect_infrastructure_asset:190`, `repair_infrastructure_asset:230`; bin safety status read. | source-verified |
| Reachable | Repair enabling tools surfaced in alerts (`infrastructure-assets.ts:1725,1742`). | source-verified |
| Executed | Inspect/repair handlers mutate asset condition; failure kinds at `:972`. | source-verified |
| Effective | `failedStorageSpoilageFactor:948` feeds Night shrink (`market-system.ts`, `drying.ts:374`). | source-verified |
| Observable/recoverable | Failure alerts name exact repair tool; repair restores condition. | source-verified |
| Settled/durable | No duplicate repair charge (`infrastructure-assets.ts:715`); `assertInfrastructureState:1543`. | source-verified |
| Repeatable/economical | Repeated inspect is read-only; repair once; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, irrigation/housing operations.
- **Registration/availability:** `infrastructure.ts:190,230`; `TOOL_REGISTRY:579`.
- **Handler:** infrastructure inspect/repair handlers.
- **Engine mutation:** failed flags/condition in `infrastructure-assets.ts`; repair posts once.
- **Scheduler/Night caller:** Night shrink in `market-system.ts#createMarketSystem` and `drying.ts#grainNightShrinkLoss:374`.
- **Persisted state/invariants:** asset condition/failures; `assertInfrastructureState:1543`.
- **Observation/alert:** `observe.ts:2702`; alerts with `repair_infrastructure_asset`.
- **Ledger/NAV:** repair cost posts once; NAV condition residual at `scoring.ts:220`.
- **Exact symbols:** `src/farmbench/tools/registry/infrastructure.ts:190,230`; `src/farmbench/engine/infrastructure-assets.ts:948,972,1108,1543,1725,1742`; `src/farmbench/engine/drying.ts:374`.

## Positive path
Fail a well, inspect, repair; assert irrigation is blocked then restored with one repair charge.

## Negative / guard path
Fail a bin and skip repair; assert Night shrink multiplier applied; repair twice and assert no duplicate charge.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
