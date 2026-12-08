# Stage 8 — Profit and repeatability

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: reconcile labour, training, payroll, workers' comp, PPE, fatigue losses and bunch revenue into cash and NAV; repeat a second seasonal hiring/cutting cycle and cross a year boundary.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | labour, harvest, finance and scoring tools | source-verified |
| Reachable | Yes | second hire/cut cycle allowed | source-visible |
| Executed | Yes | payroll/compliance Night pass; cut labour posting | source-verified |
| Effective | Partially | cost side is live; delivery-commitment side is not crew-bound (FL-01) | source-verified |
| Observable/recoverable | Yes | FINANCE / observation alerts | source-visible |
| Settled/durable | Yes | `postLedgerEntry` (`src/farmbench/engine/ledger.ts:147`), `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1028`), `detailedNavSync` (`src/farmbench/engine/state/nav.ts:78`), invariants (`state/invariants.ts:117`) | source-verified |
| Repeatable/economical | Not established | no runtime run executed | historical |

## Stage trace

- Tool/action: hire → schedule → cut → pay → sell, repeated.
- Handler: labour-management, workforce, crop-completion.
- Engine mutation: cash, labour, worker state, inventory.
- Scheduler/Night: `createSchedulerSystem`, `advanceLabourComplianceNight`, `advanceWorkerPerformanceNight`.
- Persisted state/invariants: payroll, standing duties, workers.
- Observation/alert: `crewPayRampProjection`, `domainObservationAlerts`.
- Ledger/NAV: labour/wage debits; bunch revenue credits.

## Findings

- **FL-03 (Low):** the peak-hiring helpers (`isPeakHirePhase`, `seasonalCrewDemand`, `hireSurgeMultiplier`, `labour-management.ts:105-619`) are phase-generic, not flower-blend-specific; there is no bloom-peak coupling to the flower flowering window. Advisory only.
- **FL-04 (Low, corrected):** the flower heat grade branch does exist (`timing-curves.ts:682-695`; `crop-zones.ts:1507-1509`; `flower-quality.ts:55-78`), so AUD-02 is stale; only a heat effect on cutting labour is missing.

## Economic result

Technical support is partial; economic viability is **not established**. No 365-day seed-42 run was executed, and the committed reference year is unprofitable on seeds 1–3, which does not prove or disprove this persona.

**Result: not established (economic), partially functional (technical).**
