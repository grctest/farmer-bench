# Stage 1 — Identity, role string and how the agent hires it

Scope: verify `operator` is the default hireable role, validated hire terms, and the machinery-band key mismatch is handled. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Default hire role | `const role = stringArg(input,'role') || 'operator'` (`tools/registry/labor.ts:339`) | source-verified | omitted role → operator |
| Role string | `WorkerRole` includes `operator` (`labour-management.ts:123-128`) | source-verified | exact `operator` |
| Band mismatch handled | `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`) | source-verified | 1800–3200¢; prompt 1500 floor stale (OPE-01) |
| Hire-term validation | skill 0.3–2/1 (`:415-428`), wage band (`:431-469`), shift ≤12/8 (`:470-479`), morale 75, fatigue 0, reliability 0.6–0.98, no-show 0–0.4 | source-verified | handler-enforced |
| Cert declaration rejected | `tools/registry/labor.ts:481-497`, description `:317` | source-verified | OPE-02 fixed |
| Live worker | `workerAvailable` (`labor.ts:418-425`) | source-verified | new operator schedulable |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `hire_worker` (single `laborToolEntries` entry) |
| Registration / availability | `externalLaborAllowed`, headcount ≤ owner span (`tools/registry/labor.ts:315,329-338`) |
| Handler | inline handler at `:318` |
| Engine mutation | validated `WorkerState` appended |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | worker seams; no caller-minted high-skill/out-of-band hire |
| Observation / alert | `get_hire_market`/`get_worker_exposure`; specific validation codes |
| Ledger/NAV settlement | hiring cost and workers-comp seam |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-01 (Low); OPE-02 resolved. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `hire_worker` without `role` creates an operator at 1800–3200¢/hr.
- Negative: 1500¢ returns `WAGE_OUT_OF_BAND`; declared certs return `VALIDATION_ERROR` naming `manage_workforce`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-01`. No runtime provider or full suite was run.
