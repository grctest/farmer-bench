# Stage 1 — Identity, role string and how the agent hires it

`operator` is the default hireable role, the role string is exactly `operator`, and the `machinery` wage-band key mismatch is resolved through one published map at every consumer. All hire bounds are enforced by the handler.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Default role | `const role = stringArg(input,'role') \|\| 'operator'` (`src/farmbench/tools/registry/labor.ts:343`) | source-verified |
| Role vocabulary | `validRoles = ['operator','field','livestock','logistics','foreman']` (`labor.ts:344-352`) | source-verified |
| Band mismatch | `ROLE_WAGE_BAND = { operator: 'machinery', ... }` (`src/farmbench/engine/labour-management.ts:130-146`); catalog bands keyed `machinery` 1800–3200 (`catalog/data/labour/labour.json`) | source-verified |
| Band consumers | `labor.ts:448-450` (hire), `tools/registry/advanced-systems.ts:146-149` (wage readout) - both via the map | source-verified |
| Wage validation | `wage` must be a safe integer inside `[min,max]` of the resolved band, else `WAGE_OUT_OF_BAND` (`labor.ts:470-490`) | source-verified |
| Skill | 0.3–2.0, default 1, market candidate may bind (`labor.ts:406-436`) | source-verified |
| Shift | default 8, `(0,12]` (`labor.ts:493-505`) | source-verified |
| Reliability / no-show | 0.6–0.98 and 0–0.4, candidate floors (`labor.ts:524-580`) | source-verified |
| Initial state | `morale: 75`, `fatigue: 0`, `employed: true`, no certifications (`labor.ts:640-650`) | source-verified |
| Workers' comp | default covered, boolean validated (`labor.ts:596-610`) | source-verified |
| Certs cannot be declared | non-empty `certifications` → `VALIDATION_ERROR` with `manage_workforce` (`labor.ts:508-522`) | source-verified |
| Availability | `workerAvailable` (`src/farmbench/engine/labor.ts:465-476`) applies immediately to the new `WorkerState` |
| Creation | `hireWorker` appends to `labour.workers` (`labour-management.ts:22-27`) |

## Trace

- Public action: `hire_worker {role?, skill?, hourlyWageCents?, shiftHours?, reliabilityScore?, noShowProb?, workersComp?, index?}`.
- Registration: `laborToolEntries` `labor.ts:316`.
- Dispatcher: `invokeTool` → `normalizeToolArgKeys` → `validateToolArgs` (`runner/dispatcher.ts:924-947`, `1284-1305`).
- Handler: `labor.ts:324-770`.
- Engine mutation: `labour.workers`, `workerSeams` (reliability, no-show, comp), ledger hire fee.
- Scheduler/Night: capacity counts the worker (`scheduler/capacity.ts:354-420`).
- Persisted state/invariants: `WorkerState`, `WorkerSeamState`.
- Observation/alert: workforce status.
- Ledger/NAV: hire fee debit `labor` / credit `cash` (`labor.ts:700-730`), reconciled by `assertStateInvariants` (`state/invariants.ts:218-222`).
- Evidence: source-verified.

## Findings

- **OPE-02 (Low):** the audit contract's "hourly-wage validation 1500–3200¢" does not match the operator band: an `operator` is validated against the `machinery` band 1800–3200¢; 1500¢ is only valid for the `field` band. The mismatch is intentional and documented, but the contract number is stale.
- **OPE-03 (Low):** `hire_worker`'s description advertises "$50 hiring cost" (`labor.ts:322`) while the actual fee is `HIRE_MARKET_BASE_COST_CENTS × surge × reliability upcharge` (`labour-management.ts:677-693`, surge 1.25–1.4 in crunch) - the result does disclose `hiringCostCents`, `urgencyPremiumCents` and `hiringBaseCents`.

## Verdict

**Fully functional.** Default role, band resolution, bounds and creation are all real handler logic; the two findings are documentation drift.
