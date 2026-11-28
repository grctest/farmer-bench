# Stage 1: Identity, role string and how the agent hires it

## Auditor stance

Seed `farmbench-audit-049-operator`, ruleset `standard`, farm hiring operators as default capacity, 365 days. **Stage verdict: Functional (OPE-01 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Default hireable role | `hire_worker` handler: `const role = stringArg(input,'role') || 'operator'` (`tools/registry/labor.ts:344`) | source-verified | omitted role yields `operator` |
| Role string | `WorkerRole` includes `operator` (`labour-management.ts:123-128`) | source-verified | exact string `operator` |
| Wage band mismatch handled | `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`); handler band check (`:430-448`) | source-verified | machinery band 1800–3200¢; prompt's 1500–3200 stale (OPE-01) |
| Hire-term validation | skill 0.3–2 default 1 (`:366-400`), wage band, shift ≤12 default 8 (`:450-466`), reliability 0.6–0.98 (`:499-514`), no-show 0–0.4 (`:523-534`), morale 75 (`:605`) | source-verified | handler-enforced, not caller-supplied |
| Workers comp | `set_workers_comp` (`tools/registry/labor-payroll.ts`), covered default | source-verified | coverage seam applied |
| Live worker | `workerAvailable` (`labor.ts:270-277`) | source-verified | new operator immediately schedulable |
| Cert declaration rejected | `tools/registry/labor.ts:481-497`, description `:317` | source-verified + committed-artifact | OPE-02 FIXED: description now matches handler |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `hire_worker` registered once in `laborToolEntries`; unique names asserted (`tools/registry.ts:635-644`). |
| Reachable | `externalLaborAllowed` predicate (`tools/registry/labor.ts:315`); headcount ≤ owner span (`:329-334`). |
| Executed | Dispatcher → validation → handler: market candidate/skill/wage/shift/cert validation precedes worker creation. |
| Effective | Persisted `WorkerState` with validated terms; no caller can mint a high-skill or out-of-band hire. |
| Observable/recoverable | `get_hire_market`/`get_worker_exposure` publish candidate pool and terms; validation codes specific. |
| Settled/durable | Worker state persists through Night (`labor-system.ts:719`). |
| Repeatable/economical | Deterministic market draw; no run executed. |

## Stage-specific trace

The `machinery`/`operator` key mismatch is handled by `ROLE_WAGE_BAND` (`labour-management.ts:139-145`); the prompt's 1500¢ floor is the `field` band. `hire_worker` validates a declared skill against the seeded market ceiling (`tools/registry/labor.ts:366-400`), preventing a synthesized high-skill operator. Default terms: skill 1, shift 8 h, morale 75, fatigue 0, reliability 0.85, no-show `1 − reliability` clamped 0–0.4.

## Stage findings and fixes

OPE-01 (Low); OPE-02 resolved. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: `hire_worker` without `role` creates an operator at 1800–3200¢/hr.
- Negative: 1500¢ returns `WAGE_OUT_OF_BAND`; declared certs return `VALIDATION_ERROR` naming `manage_workforce`.
- Probe status: **not run**.
