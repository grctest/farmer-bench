# Stage 1 — Identity, role string and hiring

**Stage verdict: Partially functional.** The role string `field` is accepted and persisted on `WorkerState`, and the catalog carries the distinct 1500–2600¢/hr field band, but `hire_worker` validates wages against the union of all role bands (1500–3200¢/hr), so a caller can set a field wage outside its band. Finding `FW-01`; supporting `FW-05`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `hire_worker` registered once at order 47; `get_hire_market` read-only at 47.2; generated schemas admit `role`, `hourlyWageCents`, `skill`, `index` (source-verified) |
| Reachable | PASS | `available: externalLaborAllowed`; headcount/cash/skill validation; no hidden caller-forged role capability (source-verified) |
| Executed | PASS | Handler builds `WorkerState`, seeds `hiredDay`/`hiredYearIndex`, posts hire cost once (source-verified) |
| Effective | FAIL | Wage validation uses global min/max rather than the `field` band (source-verified) |
| Observable + recoverable | PASS | Hire result echoes role and wage; `get_hire_market` publishes candidate pool (source-verified) |
| Settled + durable | PASS | `postLedgerEntry` + `finance.cashCents` once; `WorkerState` persists across ticks (source-verified) |
| Repeatable + economical | FAIL | Band breach is caller-controlled, so per-unit labour cost is not bounded by the field economics (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Role vocabulary includes exactly `field` | `src/farmbench/tools/registry/labor.ts:107-121` | source-verified |
| Catalog field band is 1500–2600¢/hr, distinct from machinery 1800–3200, livestock 1600–2800, logistics 1700–3000 | `src/farmbench/catalog/data/labour/labour.json:3-24` | source-verified |
| Hire validates against `Math.min(...bands)` / `Math.max(...bands)` across all bands | `src/farmbench/tools/registry/labor.ts:170-189` | source-verified |
| `WorkerState` stores `role`, `hourlyWageCents`, `hiredDay`, `hiredYearIndex` | `src/farmbench/engine/labor.ts:19-56` | source-verified |
| `workerAvailable` reads employed/injury/fatigue/shift hours | `src/farmbench/engine/labor.ts:191-198` | source-verified |
| No silent role upgrade on hire; `promote_worker` is explicit | `src/farmbench/tools/registry/labor.ts:324-337`, `:435-485` | source-verified |
| Market candidate wage ask published but never used as hired wage | `src/farmbench/engine/labour-management.ts:672-725`, `src/farmbench/tools/registry/labor.ts:550-573`, `:170-174` | source-verified |
| Hiring cost surges by phase and reliability | `src/farmbench/engine/labour-management.ts:632-665` | source-verified |
| Prior audits treat hire reachability as closed | `lat.md/agent-readiness.md:19-27` (post-v2 remediation) | historical |

## Full trace

- **Public tool / action + exact schema.** `hire_worker` (domain `labor`, action `hire`, phase `M/A/E`) at `src/farmbench/tools/registry/labor.ts:90-101`; generated closed schema from `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:392-427` with per-tool keys recorded in `src/farmbench/tools/input-schema-fallbacks.json` (`role`, `hourlyWageCents`, `hourly_wage_cents`, `skill`, `index`, `workerId`, `shiftHours`, `certifications`, `seasonPhase`, `reliabilityScore`, `noShowProb`, `workersComp`). `get_hire_market` has a hand-written schema at `src/farmbench/tools/registry/labor.ts:539-548`.
- **Registration / availability predicate.** Entries spread once into `orderedTools` at `src/farmbench/tools/registry.ts:170-173`; `TOOL_REGISTRY` asserts unique names at `:431-441`; `providerVisibleTools()` filters placeholders at `:520-522`; `availableToolsForState` applies `tool.available` and `prerequisite` at `:498-517`; `hire_worker.available = externalLaborAllowed` at `src/farmbench/tools/registry/labor.ts:98` and `src/farmbench/engine/labour-management.ts:127-130`.
- **Handler.** `hire_worker.invoke` at `src/farmbench/tools/registry/labor.ts:101-429`: validates role, derives `seasonPhase` (caller value is echoed in `ignoredArgs`, not used as a hidden gate), selects market candidate only when `index` is supplied, validates skill `[0.3,2]`, wage, shift hours `[0,12]`, certifications from `CERT_EXAM_IDS`, reliability `[0.6,0.98]`, no-show `[0,0.4]`, then builds the worker and posts the hire debit.
- **Engine mutation.** `labour.workers` append via `hireWorker`-equivalent inline append at `:343-346`; worker seam upsert with reliability/no-show/comp at `:347-360`; `extendedSystems.labourManagement` counters at `:382-390`.
- **Scheduler / Night caller.** No scheduler call at hire; the worker becomes visible to `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:84-86`) and `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:257-263`) on subsequent ticks; nightly wage settlement at `src/farmbench/engine/labor-system.ts:865-885`.
- **Persisted state + invariants.** `WorkerState`, `LabourState`, worker seam persist through `runTick` (`src/farmbench/engine/tick.ts:26-45`); ledger cash/finance consistency checked by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:94`, hub sweep); worker seam bounds by `assertWorkerSeams` (`src/farmbench/engine/state/invariants-foundation.ts:42`, `:386`). Worker-id uniqueness is checked in the handler (`:338-342`) rather than by the hub.
- **Observation / alert.** Hire result echoes `onboardingDays`, `rampDaysRemaining`, `reliabilityScore`, `noShowProb`, `workersCompCovered` at `src/farmbench/tools/registry/labor.ts:417-427`; `readiness.crew` lists employed hands at `src/farmbench/engine/observe-views.ts:1917-1937`; `crewHint` at `src/farmbench/engine/observe.ts:1752`.
- **Ledger / NAV settlement.** Hiring cost posted to `labor`/`cash` at `src/farmbench/tools/registry/labor.ts:361-377`; cash reduced at `:391-394`; NAV reads cash through `src/farmbench/engine/scoring.ts#computeNav` (committed-artifact: `lat.md/scoring.md:7-11`). No wage posted at hire.
- **Exact source symbols.** `laborToolEntries`, `hire_worker.invoke`, `get_hire_market.invoke`, `WorkerState`, `workerAvailable`, `hireMarketCandidate`, `externalLaborAllowed`, `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `assertStateInvariants`.
- **Evidence class.** All claims above are **source-verified** except the NAV role note (**committed-artifact**) and the prior-audit status line (**historical**). No runtime probe was performed.

## Consequence

A `field` worker can be hired for up to 3200¢/hr — 23% above the published ceiling — and that rate is used by `planChore` pay, nightly `updateWorkerDay` pay and payroll settlement. The distinct field band is therefore advisory only. See `FW-01` and `FW-05` in [findings-and-fixes.md](findings-and-fixes.md).
