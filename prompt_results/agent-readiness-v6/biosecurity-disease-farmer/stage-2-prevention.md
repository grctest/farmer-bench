# Stage 2 — Prevention

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-health.ts#herdHealthToolEntries, tools/registry/predation.ts#predationToolEntries; schema: vaccinate and diagnostic take herdId; predation actions take site/method ids | source-verified |
| Reachable | Partially functional | livestock/predation domains; M/A/E | source-verified |
| Executed | Partially functional | vaccinateHerd (engine/livestock-disease.ts), installPredatorControl/checkBarnHygiene/chooseDisposalMethod (engine/predation.ts); Night caller: advancePredationNight via createLaborSystem (engine/labor-system.ts) | source-verified |
| Effective | Partially functional | Vaccine efficacy, hygiene, disposal method and predation introduction multipliers feed disease risk | source-verified |
| Observable and recoverable | Partially functional | Alerts derive from disease state; source symbols: tools/registry/herd-health.ts#herdHealthToolEntries, tools/registry/predation.ts#predationToolEntries | source-verified |
| Settled and durable | Partially functional | No direct cash; prophylaxis cost via task settlement; state/invariants: Disease state persisted on herd | source-verified |
| Repeatable and economical | Partially functional | All named helpers exist; predation Night caller is live for owner-only farms via createLaborSystem. A paid task is not itself proof of immunity (efficacy is state-derived). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | husbandry_task task=vaccinate, schedule_health_programme, run_herd_diagnostic, manage_predation register/install/hygiene/dispose (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | vaccinate and diagnostic take herdId; predation actions take site/method ids | source-verified |
| Registration entry (exactly one) | tools/registry/herd-health.ts#herdHealthToolEntries, tools/registry/predation.ts#predationToolEntries | source-verified |
| Availability predicate | livestock/predation domains; M/A/E | source-verified |
| Handler | vaccinateHerd (engine/livestock-disease.ts), installPredatorControl/checkBarnHygiene/chooseDisposalMethod (engine/predation.ts) | source-verified |
| Engine mutation | Vaccine efficacy, hygiene, disposal method and predation introduction multipliers feed disease risk | source-verified |
| Scheduler / Night caller | advancePredationNight via createLaborSystem (engine/labor-system.ts) | source-verified |
| Persisted state and invariants | Disease state persisted on herd | source-verified |
| Observation / alert | Alerts derive from disease state | source-verified |
| Ledger / NAV settlement | No direct cash; prophylaxis cost via task settlement | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

All named helpers exist; predation Night caller is live for owner-only farms via createLaborSystem. A paid task is not itself proof of immunity (efficacy is state-derived). source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
