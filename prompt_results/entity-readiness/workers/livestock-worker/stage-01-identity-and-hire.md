# Stage 01 — Identity, role string and hiring

Prompt section 3.1: is there exactly one `livestock` role, is it paid from the livestock
wage band 1600–2800¢/hr, does the new `WorkerState` into `workerAvailable`, are `milker`
and `stockperson` specialties attached to the role (not separate role strings)?

Evidence class: **source-verified** unless marked otherwise. No fixed-seed dispatcher probe
was run; runtime ordering is not claimed.

## Evidence matrix

| Gate | What the source does | Symbol | Evidence |
|---|---|---|---|
| Role vocabulary | `WorkerRole` union contains `'livestock'`; `ROLE_WAGE_BAND.livestock === 'livestock'` | `labour-management.ts#WorkerRole`, `labour-management.ts#ROLE_WAGE_BAND` | source-verified |
| Tool schema | `hire_worker` validates `role` against `['operator','field','livestock','logistics','foreman']` | `tools/registry/labor.ts#laborToolEntries` (line ~343) | source-verified |
| Wage band data | `catalog/data/labour/labour.json` — livestock `1600`/`2800` (distinct from machinery 1800/3200, field 1500/2600, logistics 1700/3000) | `catalog/data/labour/labour.json` | source-verified |
| Wage validation | handler resolves band via `ROLE_WAGE_BAND[role]`, rejects out-of-band with `WAGE_OUT_OF_BAND` (`wage < min || wage > max`) before any state write | `tools/registry/labor.ts#laborToolEntries` (~line 463) | source-verified |
| Worker creation | `hireWorker(existing, worker)` appends the `WorkerState`; `hourlyWageCents` is the validated band rate; `employed: true` | `labour-management.ts#hireWorker` | source-verified |
| Market candidate | `hireMarketCandidate` produces skill 0.3–2.0, reliability 0.6–0.98 and a wage ask; the handler clamps the ask to the band and defaults skill/default wage to the weekly pool ceiling | `labour-management.ts#hireMarketCandidate` | source-verified |
| Availability read | `workerAvailable(worker, hours)` returns true for the new worker (`employed`, no injury, no illness, no time off, fatigue < 90, hours ≤ shift × 1.5) | `labor.ts#workerAvailable` | source-verified |
| Specialties attached | `milker {minSkill 0.5}` and `stockperson {minSkill 0.5}` live in `WORKER_SPECIALTIES`, not in the role enum; assigned via `setWorkerSpecialty` on an employed worker | `workforce.ts#WORKER_SPECIALTIES`, `workforce.ts#setWorkerSpecialty` | source-verified |
| Hire cost / ledger | $50 `labor` debit / `cash` credit via `postLedgerEntry` (one entry), 14-day onboarding ramp for skill < 0.8 | `tools/registry/labor.ts#laborToolEntries`, `labour-ramp.ts` | source-verified |

## Notes

- `manage_workforce action=hire` reuses the same `hire_worker` handler, so the wage-band gate
  cannot be bypassed by the second entry point (`source-verified`).
- `milker` and `stockperson` are production specialties, not roles: a `livestock` worker can
  hold at most one specialty (the seam stores a single `specialty` string) and the minimum
  skill 0.5 is enforced in `setWorkerSpecialty` (`SKILL_TOO_LOW`) and in every care-task
  binding through `SPECIALTY_FOR_CARE_TASK` (`SPECIALTY_REQUIRED`).
- The `livestock` role has no distinct behavioural gate beyond its wage band; field/livestock
  capacity is otherwise the same worker record. This matches the prompt's description of the
  worker as "working capacity that arrives on time and disappears at day end".

## Stage verdict

**Functional** (source-verified). No finding raised at this stage.
