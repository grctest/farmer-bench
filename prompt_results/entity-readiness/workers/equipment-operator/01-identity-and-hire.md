# Stage 1 — Identity, role string and how the agent hires it

**Verdict: Partially functional (source-verified).** `operator` is the default hireable role and the `operator` → `machinery` wage-band mapping is real code, not an accident. The catalog key/role-string mismatch is resolved by an explicit map, but the band key stays `machinery` (documented as a compatibility seam) and the default hire skill is the week's market ceiling rather than the prompt's stated `1` (OPE-09).

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | One `TOOL_REGISTRY` entry `hire_worker` (`src/farmbench/tools/registry/labor.ts:332-336`, order 47); domain `labor`, phase `M/A/E`; schema generated closed from `input-schema-fallbacks.json`; no shadow registration | Pass |
| **Reachable** | `available: externalLaborAllowed`, phase gate `M/A/E`; owner may always play operator (implicit `W-owner`), `OWNER_SPAN_OF_CONTROL` headcount cap checked first | Pass |
| **Executed** | Handler validates and normalizes; appends `WorkerState`; writes a worker seam; posts hiring cost through `postLedgerEntry` | Pass |
| **Effective** | Default `role = 'operator'`; wage resolved from the `machinery` catalog band (1800–3200¢); no-show derived from reliability, not caller-set | Pass |
| **Observable** | `get_observation` returns `labour.workers` (new operator visible immediately); `get_hire_market` shows the candidate pool and asks | Pass |
| **Durable** | `WorkerState` persisted in state; invariants `assertLabourWorkers` validate skill 0.3–2, shift (0,12], fatigue 0–100 | Pass (wage band not invariant-checked — OPE-08) |

## Complete trace

- **Public tool/action:** `hire_worker` — domain `labor`, action `hire`, phase `M/A/E`, `available: externalLaborAllowed`, order 47.
- **Schema:** generated closed schema from `src/farmbench/tools/registry/input-schema-fallbacks.json`; accepts `role`, `skill`, `hourlyWageCents`, `shiftHours`, `index`/`candidateIndex`, `reliabilityScore`, `workerId`, etc.
- **Handler:** `laborToolEntries` (`src/farmbench/tools/registry/labor.ts:342`).
  - `const role = stringArg(input, 'role') || 'operator'` — **line 363**; role list is `operator|field|livestock|logistics|foreman`.
  - Wage band: `const bandKey = ROLE_WAGE_BAND[role as WorkerRole] ?? role` — **line 463**; `ROLE_WAGE_BAND['operator'] = 'machinery'` in `src/farmbench/engine/labour-management.ts`; band data is `src/farmbench/catalog/data/labour/labour.json` (`wage_bands.machinery` min 1800 max 3200, `max_hours_per_day: 12`, `overtime_multiplier: 1.5`). Out-of-band rate → `WAGE_OUT_OF_BAND` (**line 504**). Missing bands → `CATALOG_REQUIRED`.
  - Skill: caller skill validated 0.3–2 and clamped to the seeded market ceiling (`marketSkillCeiling`, ~line 425/441–445). A bare hire with no `skill` defaults to the best candidate's skill (market-driven, not literal 1).
  - Shift: caller value validated `(0, 12]`, default 8.
  - Reliability: caller value validated `[0.6, 0.98]`, default candidate or 0.85. **`noShowProb = 1 - reliabilityScore` — line 572**, written to the worker seam, never caller-supplied (echoed as `ignoredArgs` if sent).
  - Certifications: caller-supplied certs rejected (`VALIDATION_ERROR`, `enablingTool: manage_workforce`); new operator starts with `certifications: []`.
  - Seed state: `fatigue: 0` (**line 632**), `morale: 75` (**line 638**), `payAccruedCents: 0`, `employed: true`.
  - `workersComp` default `true`; `set_workers_comp` flips it later.
  - Duplicate worker id guard; `W-owner` id reserved (`WORKER_ID_RESERVED`).
- **Engine mutation:** `hireWorker` (`labour-management.ts`) appends the `WorkerState`; `upsertWorkerSeam` stores reliability/no-show/comp flags; `hiringCostCents` (`labour-management.ts:686`) = base $50 × phase surge × low-reliability upcharge; `postLedgerEntry` debits `labor` and credits `cash` once.
- **Scheduler/Night caller:** no scheduler caller needed; `workerAvailable` (`src/farmbench/engine/labor.ts:518`) sees the new operator on the next read (employed, no injury/illness, 0 fatigue, `shiftHours > 0`).
- **Persisted state / invariants:** `state.labour.workers[]` (`WorkerState`) and `state.workerSeams[]`; `assertLabourWorkers` (`src/farmbench/engine/state/invariants-foundation.ts`) validates skill, shift, fatigue, employment; it does **not** bound wage to the catalog band (OPE-08).
- **Observation / alert:** observation worker view publishes role, skill, wage, fatigue, certifications, specialty, `hoursUsedToday`, `shiftHours`, `overtimeMultiplier`, `noShowProb`, `resignationRisk`.
- **Ledger / NAV settlement:** hiring cost is a one-time cash outflow; announced in the handler description ($50 base).

## Findings

- **OPE-09 (Low, source-verified):** the bare-hire skill default is the seeded weekly best candidate (0.5–1.7 clamped to the market ceiling), not the prompt's documented `1`. This is deliberate market design but diverges from the stated "default 1"; document the choice or change the prompt.
- **Wage band key mismatch (documented, not open):** the catalog still keys the operator band as `machinery`. `ROLE_WAGE_BAND` handles it explicitly and the hire fails closed (`CATALOG_REQUIRED`) if the band is missing. Recommend a catalog alias/rename only if a breaking catalog change is desirable.
- **OPE-08 (Low):** see Stage 6.
