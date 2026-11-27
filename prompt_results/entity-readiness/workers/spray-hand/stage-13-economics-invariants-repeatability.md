# Stage 13 — Economics, invariants and repeatability

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `hire_worker`, `manage_workforce certify/spend_limit/specialty`, `spray_field`, `pay_payroll`, `manage_sprayer`, `get_observation`, `get_action_capacity` | Full working-capacity surface exposed | source-verified |
| Registration / availability predicate | `TOOL_REGISTRY` `src/farmbench/tools/registry.ts:380-429`, `availableToolsForState` `:498-517`, `providerVisibleTools` `:520-522`, `exportToolSchemas` `:586+` | One entry per name; duplicates throw; placeholder hidden | source-verified |
| Handler | dispatcher `invokeToolCore` `src/farmbench/runner/dispatcher.ts:881-1526`; `validateToolArgs` `src/farmbench/runner/tool-validation.ts:39-71`; `normalizeToolArgKeys` applied at invoke `dispatcher.ts:1387` | Validation before normalization, then real handler | source-verified |
| Engine mutation | Hiring `labor.ts:299-374`; exam `workforce.ts:553-577`; chemical debit `crop-operations.ts` spray core; calibration waste `machinery-system.ts:660-677`; stop breach `crop-operations.ts:807-830` | Every spray-hand cost has a handler-side mutation | source-verified |
| Scheduler / Night caller | `createStandardSystems` (`lat.md/simulation.md:13-17`); `runTick` `src/farmbench/engine/tick.ts:103`; `createSchedulerSystem` `scheduler/index.ts:1317-1696`; `createLaborSystem` `labor-system.ts:623-1096` | Canonical system order; Night settles labour/finance/compliance | source-verified |
| Persisted state + invariants | `assertStateInvariants` `tick.ts:103` + hub `src/farmbench/engine/state/invariants.ts:110-111` (sprayer hygiene, standing duties); `invariants-extra.ts:1130-1134` (worker seams); `invariants-foundation.ts:74-83` (field REI) | Invariants run at every tick and on persisted reads (`lat.md/invariants.md:5`) | source-verified |
| Observation / alert | `buildObservation` `src/farmbench/engine/observe.ts`; `readiness`, `pendingInputs`, opportunities (`lat.md/tools.md:19-24`) | Agent-visible next actions | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` `src/farmbench/engine/ledger.ts`; `scoreFarmRun` `src/farmbench/engine/scoring.ts` (neighbour standing bucket `:366-377`); `terminalSettlementPosting` `lat.md/scoring.md:19` | Balanced postings; NAV reads standing but has no worker/cert asset | source-verified |

## Full trace

- **Economics reconciled from source:** hire cost (catalog wage band + surge), two exams × 6,000c (or free at hire — SH-02), wages via `payAccruedCents → wagesPayableCents → pay_payroll`, crop-protection chemical inventory debit, calibration waste, stop-breach rebook, compliance penalties, comp claims and standing-based NAV loss. All post through `postLedgerEntry`; `assertLedgerBalanced` guards every check (`lat.md/finance.md:9-11`).
- **Scoring:** `scoreFarmRun` computes holding and forced-liquidation NAV; neighbour standing enters `environmentalQualityBreakdown`; no line item credits a spray hand's skill/certificate as an asset. Hiring a worker is therefore a pure cost unless their work changes crop/standing outcomes.
- **Persistence across tick/year:** worker/cert/seam state, field REI/plant-back/sprayDamage, hygiene residue/contamination, neighbour standing and ledger rows all live in FarmState and are validated at each tick. Night uses absolute-day math for pause TTL and overdue orders (`scheduler/index.ts:1369-1414`) so year boundaries are handled.
- **Repeatability:** second spray cycle can reuse the same worker and certs (stored on WorkerState/seam); `certAttempts` persists and caps at 12; cooldown is not enforced (SH-03) so attempts can cluster within one day; `recordSprayResidue` forces a cleanout or `uncleanOverride` on a changeover.
- **Guard paths:** see stage 12; no credited crop quality or erased chemical cost on failed review/settlement.
- **Evidence limits:** no dispatcher probe, no `bun test`, no live provider, no 365-day role-level NAV measurement were authorized. The published whole-farm reference (`README.md:3-5`, `docs/reference/scripted-year-baseline.json`) is seed-dependent (seed 1 unprofitable, seeds 2–3 profitable per `lat.md/agent-readiness.md:83`) and is **not** evidence that a spray-hand persona is profitable. `committed-artifact` timeline: CHANGELOG 2026-11-17 records spray residue/label gates and the v6 spray-ticket lens wave; these are dated artifacts, not proof of today's runtime (`CHANGELOG.md:8,38`).

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Registry single-source and schema export verified |
| Reachable | Pass | No hidden prerequisites beyond cash/stock/capacity |
| Executed | Pass | Handlers, scheduler, Night systems wired |
| Effective | Pass | Costs and field/standing effects real |
| Observable | Pass | Readiness/opportunities/notices |
| Settled | Pass | Ledger balanced; invariants and snapshots durable |
| Repeatable + economical | **Not verifiable** | No authorized 365-day dispatcher run; role profitability unmeasured |

## Stage verdict

**Technically partially supported / economically not verifiable.** The cost/invariant plumbing is present and source-verified end to end, but a fixed-seed 365-day run that isolates spray-hand profitability was not executed, and source-derived arithmetic alone cannot establish it. No seed-1 or reference-profitability inference is made.
