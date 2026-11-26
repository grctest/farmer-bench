# Stage 1 — Identity, role string and how the agent hires the livestock worker

**Stage verdict: Partially functional.** The `livestock` role string is exact and the hire path creates a real `WorkerState` that `workerAvailable` accepts, but wage-band validation is role-blind and the advertised 1600–2800¢/hr band is not enforced.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| Role string is exactly `livestock` and is one of five valid roles | `src/farmbench/tools/registry/labor.ts:107-121` (`hire_worker`) | source-verified |
| Hire constructs `WorkerState` with `role`, `hourlyWageCents`, `employed: true`, `morale: 75` | `labor.ts:324-337` | source-verified |
| `hireWorker` is a pure append, no band validation | `src/farmbench/engine/labour-management.ts:21-26` | source-verified |
| `workerAvailable` reads the new worker (employed, no injury, fatigue < 90) | `src/farmbench/engine/labor.ts:191-198` | source-verified |
| Catalog carries a distinct `livestock` band 1600–2800¢/hr | `src/farmbench/catalog/data/labour/labour.json:14-18` | committed-artifact |
| Handler instead validates against **min of all bands / max of all bands** (1500–3200) | `labor.ts:175-189` | source-verified |
| `milker`/`stockperson` are specialties with minSkill 0.5, not role strings | `src/farmbench/engine/workforce.ts:28-36`; valid roles exclude them (`labor.ts:108-114`) | source-verified |
| `household` marketplace candidate helpers exist and produce skill/reliability/wageAsk | `labour-management.ts:672-725`; `get_hire_market` in `labor.ts:550` | source-verified |
| Single registry entry (no shadow/duplicate) for `hire_worker` | `tools/registry.ts:432-441` throws on duplicates; one `name: 'hire_worker'` definition | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `hire_worker` (domain `labor`, action `hire`, phase `M/A/E`) at `src/farmbench/tools/registry/labor.ts:90-101`. Generated closed fallback schema keys include `role`, `skill`, `hourlyWageCents`/`hourly_wage_cents`, `shiftHours`/`shift_hours`, `index`, `seasonPhase`, `certifications`, `reliabilityScore`, `noShowProb`, `workersComp`, `workerId` (`src/farmbench/tools/input-schema-fallbacks.json` entry `hire_worker`; `input-schema-fallbacks.ts:574-590`). Dispatch validation uses `validationInputSchema` (`tools/registry.ts:392-427`, `runner/tool-validation.ts:39-71`), argument mirroring via `normalizeToolArgKeys` (`tools/registry-types.ts:206-269,276-293`, called at `runner/dispatcher.ts:1385-1389`).
2. **Registration / availability predicate.** Registered once at `tools/registry.ts:170`; `providerVisibleTools` hides only placeholders (`registry.ts:519-522`); `exportToolSchemas` projects it (`registry.ts:586-644`). `available: externalLaborAllowed` (`labor.ts:98`; `labour-management.ts:127-130`), and non-interactive phases reject mutation (`dispatcher.ts:1014-1035`).
3. **Handler.** `hire_worker.invoke` at `labor.ts:101-410`: headcount cap 10, role check, skill 0.3–2, wage check, shift 0–12h, certification vocabulary restricted to `CERT_EXAM_IDS`, reliability 0.6–0.98, no-show ≤0.4, cash check, then worker record + seam + ledger.
4. **Engine mutation.** `hireWorker` append (`labour-management.ts:21-26`); `upsertWorkerSeam` records reliability/no-show/comp/contact (`task-assignments.ts:587-602`); `postLedgerEntry` debits `labor`, credits `cash` by the hiring cost (`labor.ts:361-377`); `finance.cashCents` reduced (`labor.ts:391-394`).
5. **Scheduler / Night caller.** None for hire itself. The worker becomes a capacity source the next tick: `capacityResourcesForState` sets `crew = 1 + employed` (`scheduler/capacity.ts:80-110`) and `createLaborSystem` accrues pay/rolls injury/quit at Night (`labor-system.ts:623-1095`).
6. **Persisted state + invariants.** `FarmState.labour.workers[]` and `workerSeams[]` (`labor.ts:19-56`, `task-assignments.ts:587-602`); worker IDs checked unique by handler (`labor.ts:338-342`) and by invariant hub (`state/invariants.ts:89-111`); ledger cash reconciled (`invariants.ts:11`).
7. **Observation / alert.** `crewReadiness` publishes `role`, `skill`, `fatigue`, `morale`, `certifications`, `qualifiedOperations` (`observe-views.ts:1917-1937`, type `observe.ts:733-752`); a fresh farm gets `crewHint → hire_worker` from `buildObservation` (`machinery-labor.md` documented; `observe.ts:1669`).
8. **Ledger / NAV settlement.** Hiring cost posts once to `labor`/`cash`; wages are not posted at hire. Cash is a direct NAV asset (`scoring.ts:508`).
9. **Gate result.** Exposed ✓, Reachable ✓ (cash ≥ hiring cost; `externalLaborAllowed`), Executed ✓, Effective **partial** (role correct, band unenforced — LW-01), Observable ✓, Settled ✓, Repeatable ✓.

## Finding attached to this stage

**LW-01 (High).** `labor.ts:175-189` computes `min = min(all bands)` and `max = max(all bands)`, so a `livestock` worker can be hired at 1500¢ or 3200¢/hr, outside the catalog's 1600–2800¢/hr band. Fix and regressions: `findings-and-fixes.md`.
