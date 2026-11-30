# Stage 5 — Capital and NAV (resilient-power farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`buy_automation`, `buy_sensor`, `get_nav_breakdown`: equipment/cash postings, condition-based residual value, sensor residuals, forced-liquidation haircuts, no pure-loss or double-count treatment.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `buy_automation`/`buy_sensor` and `get_nav_breakdown:1257` registered once. | source-verified |
| Reachable | Scale/cash gates and duplicate guard in `buyAutomationAsset:142`. | source-verified |
| Executed | Purchase posts equipment debit/cash credit (`:179-186`); `serviceAutomationAsset:444` restores condition. | source-verified |
| Effective | Residual capital in `automationCapitalCents:220`, `sensorCapitalCents:233`, haircut at `:456`; id formula M-39-3 latent. | source-verified |
| Observable/recoverable | `get_nav_breakdown` discloses buckets; rejection codes for scale/cash/duplicate. | source-verified |
| Settled/durable | Unique asset ids (array-length formula today), `assertInfrastructureState:1543`. | source-verified |
| Repeatable/economical | Duplicate purchase rejected; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `buy_automation(assetKind, linkedId?)`, `buy_sensor`, `get_nav_breakdown`.
- **Registration/availability:** infrastructure/observability registry; `TOOL_REGISTRY:579`.
- **Handler:** `automation-assets.ts#buyAutomationAsset:142`, `#serviceAutomationAsset:444`.
- **Engine mutation:** equipment capital and cash ledger post; condition wears/serviced.
- **Scheduler/Night caller:** Night wear/residual effects.
- **Persisted state/invariants:** assets and sensors; `assertInfrastructureState:1543`, `assertStateInvariants:115`.
- **Observation/alert:** `observability.ts#get_nav_breakdown:1257`.
- **Ledger/NAV:** `scoring.ts#automationCapitalCents:220`, `#sensorCapitalCents:233`, `#collectRawSums:588`, `#assembleNav:654`, `#scoreFarmRun:968`.
- **Exact symbols:** `src/farmbench/engine/automation-assets.ts:142,172,444`; `src/farmbench/engine/scoring.ts:220,233,456,588,654,968`; `src/farmbench/tools/registry/observability.ts:1257`.

## Positive path
Buy a generator, assert equipment/cash post once and NAV includes condition-based residual.

## Negative / guard path
Buy a duplicate asset; assert `ALREADY_INSTALLED` and no second charge. Latent M-39-3: id reuse would follow a future removal path.

## Findings raised in this stage
M-39-3 (Low, latent).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-39-3 remains open in current source. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
