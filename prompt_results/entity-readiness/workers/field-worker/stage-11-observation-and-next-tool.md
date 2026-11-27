# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** The observation surface discloses role, skill, fatigue, morale, certifications, qualified operations, review backlog, pending soil tests with maturity dates, and enabling tools on key rejections. It does **not** disclose band wage, no-show probability, shift hours, or an elapsed-adjusted ramp-day count, and reports withheld pay under the `payAccruedCents` label. Finding `FW-06`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `get_observation`, `get_field_status`, `get_worker_performance`, `get_task_queue` registered once (source-verified) |
| Reachable | PASS | Read tools phase-gated; no hidden prerequisite (source-verified) |
| Executed | PASS | Observation rebuilt per round; pending soil-test gate at read (source-verified) |
| Effective | PARTIAL | Discloses most variables but mislabels/misstates ramp and pay (source-verified) |
| Observable + recoverable | PARTIAL | Enabling tools present for activation, review, repair and delegation; no hired-hand rest tool (source-verified) |
| Settled + durable | PASS | Observation is a projection, no mutation (source-verified) |
| Repeatable + economical | PARTIAL | Soil-test latency visible; ramp clipped to 4 opportunities may not rotate to new domains (historical) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `readiness.crew` fields role/skill/fatigue/morale/certs/qualified ops | `src/farmbench/engine/observe-views.ts:1917-1937` | source-verified |
| `crewPayRampProjection` adds pay/overdue/ramp | `src/farmbench/engine/observe-alerts.ts:1487-1492` | source-verified |
| `payAccruedCents` is populated from `withheldPayCents` | `src/farmbench/engine/observe-alerts.ts:1489` | source-verified |
| Ramp uses full `onboardingRampDays`, not `...Remaining` | `src/farmbench/engine/observe-alerts.ts:1491` vs `src/farmbench/engine/labour-ramp.ts:51-62` | source-verified |
| Wage, no-show, shift hours absent from readiness | `src/farmbench/engine/observe-views.ts:1920-1935` | source-verified |
| Pending soil tests with `availableAt` and withheld analytes | `src/farmbench/tools/registry/observe.ts:838-924` | source-verified |
| Notice enabling tools taxonomy | `src/farmbench/engine/observe-alerts.ts:1495-1520`; `src/farmbench/engine/observe.ts#noticeEnablingTool` | source-verified |
| `crewHint` points at `hire_worker` | `src/farmbench/engine/observe.ts:1752`; `src/farmbench/engine/labour-management.ts:132-144` | source-verified |
| Rejection enabling tools (activate, rest, verify) | `src/farmbench/tools/registry/delegation.ts:283-289`; `src/farmbench/engine/labor.ts:156-164` | source-verified |
| Opportunity slice capped at four and may not rotate | `lat.md/agent-readiness.md:15` | historical |
| Design expects role/skill/ramp/fatigue/hours/wage/no-show/pending tests | `plan-prompt/workers-04-field-worker.md:65` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `get_observation` read path at `src/farmbench/tools/registry/observe.ts`; `get_field_status` at `src/farmbench/tools/registry/observe.ts:790-...`; `get_worker_performance` at `src/farmbench/tools/registry/labor-performance.ts:111`; `get_task_queue`/`get_delegation_status` at `src/farmbench/tools/registry/delegation.ts`.
- **Registration / availability predicate.** All read-only and registered once; `providerVisibleTools()` at `src/farmbench/tools/registry.ts:520-522`; `availableToolsForState` at `:498-517`.
- **Handler.** `get_field_status.invoke` at `src/farmbench/tools/registry/observe.ts:790-929` gates analytes by `soilTestResultAvailable`; readiness is built in `src/farmbench/engine/observe-views.ts:1917-1937` and merged with `crewPayRampProjection` at `src/farmbench/engine/observe.ts:1829-1836`.
- **Engine mutation.** None — observation is read-only projection (`readOnly: true` on read tools).
- **Scheduler / Night caller.** Provider loop rebuilds observation per round (committed-artifact `lat.md/tools.md:19-24`); `buildObservation` at `src/farmbench/engine/observe.ts`.
- **Persisted state + invariants.** Observation reads `FarmState` after invariant gate; snapshot reads re-run `assertStateInvariants` (committed-artifact `lat.md/code-quality-improvements.md:9-11`).
- **Ledger / NAV settlement.** Observation NAV follows terminal-basis rule (`src/farmbench/engine/observe.ts`), no posting.
- **Exact source symbols.** `buildObservation`, `crewPayRampProjection`, `crewReadiness`, `soilTestResultAvailable`, `noticeEnablingTool`, `crewStrategyHint`, `visibleProfitOpportunities`.
- **Evidence class.** Engine/tool claims **source-verified**; opportunity-slice note **historical**; design line **committed-artifact**. No runtime probe.

## Consequence

An agent can see that a soil test is pending and exactly when it matures, and can see that a work order needs `activate_work_order` or `repair_machine`, or that critical work needs `verify_task`. It cannot see a field hand's band wage, no-show risk or true remaining ramp days, and the pay figure shown is withheld pay, not accrued pay. These are planning-relevant omissions for the 1.25×/1.5× and fatigue trade-offs. See `FW-06`.
