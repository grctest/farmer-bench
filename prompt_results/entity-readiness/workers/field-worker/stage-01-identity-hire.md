# Stage 1 — Identity, role string and how the agent hires it

Role string `field` resolves to the `field` wage band (1500–2600¢/hr), distinct from the other three bands; wage validation is handler-side; no hire path silently changes the role.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Role vocabulary | `validRoles = ['operator','field','livestock','logistics','foreman']` (`src/farmbench/tools/registry/labor.ts:344-352`) |
| Band mapping | `ROLE_WAGE_BAND = { field: 'field', ... }` (`src/farmbench/engine/labour-management.ts:130-146`) |
| Band values | `field` 1500–2600, `machinery` 1800–3200, `livestock` 1600–2800, `logistics` 1700–3000 (`catalog/data/labour/labour.json`) |
| Wage validation | `WAGE_OUT_OF_BAND` when outside the resolved band (`labor.ts:470-490`) |
| Role never upgraded | role is exactly the validated string; only `promote_worker` changes it, and only to `foreman` (`labor.ts:773-805`) |
| Worker creation | `WorkerState` with `morale: 75`, `fatigue: 0`, `employed: true`, no certs (`labor.ts:640-650`); `hireWorker` appends (`labour-management.ts:22-27`) |
| Availability | `workerAvailable` (`src/farmbench/engine/labor.ts:465-476`) |
| Skill bounds | 0.3–2.0, default 1 (`labor.ts:406-436`) |

## Trace

- Public action: `hire_worker {role:'field', skill, hourlyWageCents, shiftHours, ...}`.
- Registration: `laborToolEntries` (`labor.ts:316`), one entry.
- Dispatcher: `invokeTool` → `normalizeToolArgKeys` → `validateToolArgs` (`runner/dispatcher.ts:924-947`, `1284-1305`).
- Handler: `labor.ts:324-770`.
- Engine mutation: `labour.workers`, `workerSeams`, hire-fee ledger.
- Scheduler/Night: capacity counts the worker (`scheduler/capacity.ts:354-420`).
- Persisted state/invariants: `WorkerState`, `WorkerSeamState`.
- Observation/alert: workforce status.
- Ledger/NAV: hire fee (`labor.ts:700-730`), reconciled (`state/invariants.ts:218-222`).
- Evidence: source-verified.

## Findings

- **FW-02 (Low):** hire accepts skill 0.3–0.49 (`labor.ts:406-436`) although every work-order binding requires `FIELD_WORK_MIN_SKILL = 0.5` (`scheduler/index.ts:335`); such a hire cannot do field work until trained, and the hire description does not say so.

## Verdict

**Fully functional.**
