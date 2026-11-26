# Stage 13 — Failure modes, economics, invariants and repeatability

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

The named failures mostly have real consequences, but three are weaker than advertised: the unqualified-operator gate is optional, the grounded-machine gate is not re-checked mid-order, and a capacity shortfall is queued rather than contractor-routed. Ledger/NAV/invariant plumbing is present and survives ticks and year boundaries. **No runtime probe was authorized**, so no 365-day run success is claimed; economic viability of this role specifically is **Not verifiable** from source. All claims below are `source-verified` unless labelled `committed-artifact`.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| Full role surface (stages 1–12) | labor/machinery/scheduler/compliance | `TOOL_REGISTRY` (`registry.ts:380`), `providerVisibleTools` (`:520`), `availableToolsForState` (`:498`) | closed generated/hand-written schemas; `validateToolArgs` + `normalizeToolArgKeys` + `invokeTool` |
| `get_observation` / `get_season_manifest` / replay tools | observe/runner | observe/foundation groups | read-only; terminal-basis NAV, deadline/alert slices |

## Evidence matrix

| Failure / claim | Source symbol | Evidence class |
|---|---|---|
| Unqualified operator: gate exists but 0.6/specialty optional | `engine/scheduler/index.ts:206,239-307` | source-verified |
| Grounded/out-of-fuel: grounding at bind, not mid-order; fuel dry pauses after partial burn | `machine-capability.ts:81-92`; `scheduler/index.ts:567-586`; `machinery-system.ts:276-288` | source-verified |
| Overdue service: raises breakdown probability and is alerted | `machinery.ts:405-425`; `machinery-system.ts:204-216`; `observe-alerts.ts:718` | source-verified |
| Mismatched header: hard refusal (no loss settled) | `machine-capability.ts:169-201`; `harvest.ts:304-308` | source-verified |
| Out-of-window combine: priced rotor/cracked loss on the lot, not rejected | `harvest.ts:189-239`; `crop-completion.ts:995-1000,1148-1162` | source-verified |
| Capacity shortfall: queued with resume path, no auto contractor | `scheduler/index.ts:469-472,780-839,1364-1527` | source-verified |
| Wages/fuel/service/contractor/harvest loss post through `postLedgerEntry` | `labor-payroll.ts:89-123`; `scheduler/index.ts:1212-1254`; `machinery-system.ts:1012-1028,1196-1213`; `machinery.ts:1317-1329`; `crop-completion.ts` lot value | source-verified |
| `scoreFarmRun` with dual bases, machinery resale and wage liabilities | `engine/scoring.ts:461,549-593,865-869,1177` | source-verified |
| `assertStateInvariants` runs each tick and on persisted read; unique machine/operator bindings, cash/ledger equality | `engine/tick.ts#runTick`; `engine/state/invariants.ts:461-466,787-844`; `cli/commands/verify-run.ts` | source-verified |
| Hours/condition/skill/cert state durable across ticks and year boundaries | `MachineState.engineHours/lastServiceEngineHours/condition/laidUp` (`land-state.ts`); `worker.skill/certifications/training` (`labor.ts`); carry-over uses absolute run days (`scheduler/carry-over.ts`) | source-verified |
| Guard paths fail safely (rejection returns unmodified state; batch rollback) | `registry-work-order-activation.ts` rejection returns; `runner/session-snapshot.ts#restoreSessionMutable` | source-verified |
| Published 365-day reference: seed 3 profitable, seeds 1–2 unprofitable; whole-farm, dated, not role-attributable | `docs/reference/scripted-year-baseline.json` as summarized in `README.md:3-9` and `lat.md/validity-evidence.md:11` | committed-artifact |

## Full trace

1. **Public action:** the full role surface; guard paths exercised via `activate_work_order`, `hire_contractor`, `pay_payroll`, `schedule_maintenance`, `harvest_field`.
2. **Registration/availability:** one registry, duplicate-name guard (`registry.ts:432-441`), placeholder filtering, domain/state availability.
3. **Validation/normalization:** Ajv closed schemas at `validateToolArgs` (`runner/tool-validation.ts:39`), alias normalization, phase/budget/idempotency at `invokeTool` (`runner/dispatcher.ts`).
4. **Handler:** per-stage handlers; rejections return the original `state` with a specific code.
5. **Engine mutation:** work orders, worker seams, machine state, inventory lots, notices, scheduled items.
6. **Scheduler / Night caller:** `runTick` (`engine/tick.ts`) canonical order — scheduler before machinery before labor before finance; `createSchedulerSystem`, `createMachinerySystem`, `createLaborSystem`, `createFinanceSystem` (`finance-system.ts`).
7. **Persisted state + invariants:** `assertStateInvariants` at tick end and on persisted read (`persistence/snapshot-storage.ts#readLedgerRows`, `cli/commands/verify-run.ts`); `stateHash` recomputed (`facade.ts#stateHash`).
8. **Observation / alert:** `buildObservation` (`engine/observe.ts`) publishes alerts/deadlines/opportunities with enabling tools; notice ids deduplicated (`core/ids.ts#uniqueNoticeId`).
9. **Ledger / NAV settlement:** all money flows post once; `scoreFarmRun` computes holding + forced-liquidation bases; terminal settlement posting only on forced basis (`season/attempt.ts#terminalSettlementPosting`).

## Verdict reconciliation

- **Technical support: Partially functional.** The loop is wired end-to-end and most state is durable, but gates 3–4 of the seven-gate model (Executed/Effective) fail at specific execution points (`F-01`, `F-02`, `F-03`).
- **Economic viability: Not verifiable.** Source-only review cannot run a fixed-seed season through the dispatcher. The committed reference is whole-farm and scripted (`committed-artifact`), not a machine-operator margin; caller-controlled hire skill (`F-07`) and contractor rate (`F-04`) further prevent attribution. No seed, including seed 3, establishes this role's profitability.

## Gaps carried to `findings-and-fixes.md`

`F-01`, `F-02`, `F-03`, `F-04`, `F-05`, `F-06`, `F-07`, `F-08`, `F-09`, `F-10`, `F-11`, `F-12` (all), with exact fixes and regression scenarios in `findings-and-fixes.md`.
