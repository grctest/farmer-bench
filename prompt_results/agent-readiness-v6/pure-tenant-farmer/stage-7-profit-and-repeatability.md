# Stage 7 — Profit and repeatability

Stage verdict: **Not functional** while caller-forged settlement remains. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Reconcile rent, inputs, labour, crop sales, liabilities, and tenant NAV through day 365; test renewal or a second lease cycle without owned land. Separate technical support from economic viability.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | lease/finance/market tools registered once | — |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | lease/harvest/sale invokes | route to engine |
| Engine mutation | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/markets.ts#sellSpotLot` | rent and crop cash flows |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/finance-system.ts#createFinanceSystem` | Night settlement |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` | state valid across years; leased land not owned |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | obligations and deadlines visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | remaining rent a liability, not double-counted |

## Positive path

A second lease cycle after notice/renewal retains plantable fields; fixed rent and crop sales settle through canonical Night/market paths; `computeDetailedNav` counts remaining rent as a liability and excludes leased land from owned value.

## Negative / guard path

Guard paths fail safely, but the money-mint in `settle_crop_share` and rent suppression in the flex branch make the reconciled profit figure untrustworthy for a crop-share/flex tenant. Fixed-rent-only tenants avoid those two defects.

## Findings

Blocking F20-01/F20-02 remain (see [findings-and-fixes.md](findings-and-fixes.md)). No runtime/provider proof of tenant profitability is claimed; `README.md` frames the scripted driver as deterministic regression evidence, not an AI evaluation.
