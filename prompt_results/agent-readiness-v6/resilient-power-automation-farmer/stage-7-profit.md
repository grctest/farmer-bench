# Stage 7 — Profit (resilient-power farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Reconcile automation capital, service, fuel, protected yield, avoided shrink, cash and NAV across repeated outages and a no-backup control; separate uptime support from persona economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_nav_breakdown`, `get_power_status`, `get_automation_status` registered. | source-verified |
| Reachable | State derived from purchases, outages, repairs and completions. | source-verified |
| Executed | Capital/fuel/service costs post once; power seam gates work. | source-verified |
| Effective | NAV residuals and haircuts computed in scoring; M-39-1 can suppress load carry. | source-verified |
| Observable/recoverable | Status/observation reads disclose power and asset state. | source-verified |
| Settled/durable | `assertStateInvariants:115`, `assertInfrastructureState:1543`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed persona run; baseline belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `get_nav_breakdown`, `get_power_status`, `get_automation_status`, `get_infrastructure_status`.
- **Registration/availability:** observability/operations/infrastructure registry; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; settlement handlers in stages 2–6.
- **Engine mutation:** purchases, fuel burn, repairs, completion charges.
- **Scheduler/Night caller:** Night power/automation/shrink systems; scoring `scoreFarmRun:968`.
- **Persisted state/invariants:** `assertStateInvariants:115`, `assertInfrastructureState:1543`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoring.ts:220,233,456,654,968`.
- **Exact symbols:** as listed; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed repeated-outage season with generator: assert continuity, higher protected yield and NAV than the no-backup control.

## Negative / guard path (proposed, not executed)
Same outages without installed asset: assert M-39-1 blocks load carry and NAV drops, with costs posted once.

## Findings raised in this stage
E-39-1 (economic not verifiable). Uptime support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-39-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
