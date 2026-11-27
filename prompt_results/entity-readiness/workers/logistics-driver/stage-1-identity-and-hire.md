# Stage 1 — Identity, role string and hiring

This stage checks that the driver is exactly the `logistics` role, that hiring creates a real `WorkerState` in the 1700–3000¢/hr band, that `workerAvailable` sees the new hand, and that the driver is a worker and not a CONTRACTOR entry.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Role string `logistics` accepted | source-verified | `src/farmbench/tools/registry/labor.ts:108-121` (`validRoles`) | Pass |
| Catalog band `logistics` 1700–3000¢/hr distinct from other roles | source-verified | `src/farmbench/catalog/data/labour/labour.json:19-23` | Pass |
| Hire creates `WorkerState` with role, wage, skill, fatigue, employed, certifications | source-verified | `src/farmbench/tools/registry/labor.ts:324-346` | Pass |
| Wage validation uses role-specific band | source-verified | `src/farmbench/tools/registry/labor.ts:175-189` | **Fail — LOG-003** |
| `workerAvailable` gates on employed/injury/fatigue/hours | source-verified | `src/farmbench/engine/labor.ts:190-198` | Pass |
| Hired driver distinct from CONTRACTOR | source-verified | `src/farmbench/tools/registry/labor-payroll.ts:186-195`; `src/farmbench/tools/registry/machinery.ts:1251-1252` | Pass |
| `hireWorker` engine helper is the creation path | source-verified | `src/farmbench/engine/labour-management.ts:21-26` | **Fail — LOG-010** |

## Full trace

**Public tool/action + exact schema.** `hire_worker`, domain `labor`, action `hire`, phase `M/A/E` at `tools/registry/labor.ts:90-101`. No hand-written `inputSchema`; the closed generated schema comes from `TOOL_REGISTRY` (`tools/registry.ts:380-428`) using `fallbackInputSchema` and the per-tool key table. `src/farmbench/tools/input-schema-fallbacks.json` lists `role`, `skill`, `hourlyWageCents`, `hourly_wage_cents`, `shiftHours`, `certifications`, `certs`, `index`, `cdlExemptMiles`, `reliabilityScore`, `noShowProb`, `workersComp`, `escalationContact`, `workerId` for `hire_worker` — schema parity with the handler is intact (source-verified).

**Registration / availability predicate.** Exactly one registration (`grep name: 'hire_worker'` → 1 file). `available: externalLaborAllowed` (`tools/registry/labor.ts:98`), implemented at `engine/labour-management.ts:128-130` as `state.runConfig?.allowExternalLabor !== false`. `providerVisibleTools` (`tools/registry.ts:519-522`) includes it (no placeholder); `availableToolsForState` (`tools/registry.ts:498-517`) applies phase, `available`, prerequisite and livestock-only filters.

**Handler.** `tools/registry/labor.ts:101-429`: validates role against `['operator','field','livestock','logistics','foreman']` (107-121), draws seeded market candidate (122-169), validates skill 0.3–2 (163-169), reads wage (170-174), validates against the **widest** catalog band (`Math.min`/`Math.max` across all bands, 175-189), validates shift 0–12 (190-201), constrains declared certifications to `CERT_EXAM_IDS` (202-222), binds reliability/no-show (223-260), accepts `cdlExemptMiles` in 0–1000 (271-285), charges hiring cost (286-323), builds `WorkerState` (324-337) and upserts the worker seam (347-360).

**Engine mutation.** No engine mutation from `engine/labour-management.ts#hireWorker` — that helper is unwired (LOG-010). Mutation is performed inline by the handler: append to `state.labour.workers`, `workerSeams` row, `labourManagement` counters, ledger hiring debit and cash credit (361-395). `workerAvailable` (`engine/labor.ts:190-198`) reads the same `state.labour.workers` and therefore sees the new driver.

**Scheduler / Night caller.** None at hire. The worker becomes schedulable through `capacityResourcesForState` (`engine/scheduler/capacity.ts:80-110`, crew = `1 + employed`) and `availableOperatorIds` (`engine/scheduler/index.ts:1166-1177`); nightly fatigue/pay/injury/quit flow through `createLaborSystem` (`engine/labor-system.ts:623-1095`).

**Persisted state + invariants.** `WorkerState` on `state.labour.workers` (`engine/labor.ts:19-56`); `WorkerSeamState` on `state.workerSeams` (`engine/state/foundation-seams.ts`), bounded and validated by `assertWorkerSeams` (`engine/state/invariants-foundation.ts:386-394`), `assertDelegationState` (`engine/state/invariants-extra.ts:483`) and the hub `assertStateInvariants` (`engine/state/invariants.ts`), called each tick by `runTick` (`engine/tick.ts:80-103`).

**Observation / alert.** `CrewReadinessObservation` (`engine/observe.ts:732-752`) carries `role`, `skill`, `fatigue`, `certifications`; built in `engine/observe-views.ts:1917-1937` and surfaced at `engine/observe.ts:1829-1837`. `crewHint` from `crewStrategyHint` (`engine/labour-management.ts:133`).

**Ledger / NAV settlement.** Hiring cost posts `labor` debit / `cash` credit (`tools/registry/labor.ts:361-377`); cash and ledger stay reconciled by `assertStateInvariants`. No NAV-specific worker asset: hired capacity is not a scored asset, which is correct for working-capacity-only workers.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective **Partial (LOG-003)** · Observable Pass · Settled Pass · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Identity and creation are real; the 1700–3000¢/hr band is catalogued but not enforced per role.
