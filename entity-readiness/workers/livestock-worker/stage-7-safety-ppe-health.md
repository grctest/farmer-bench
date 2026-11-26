# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Worker injury, PPE and biosecurity gates exist, but standing duties ignore injury/fatigue availability and the night-work hazard is charged to the owner.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `rollInjury` can injure a hired hand; private helper called only at Night | `labor-system.ts:109-167,777-812` | source-verified |
| `workerAvailable` gates injury/fatigue in `assign_task` and operator qualification | `labor.ts:191-198`; `labor.ts:782-795`; `scheduler/index.ts:257-263` | source-verified |
| `advanceStandingDuties` never checks injury/fatigue | `workforce.ts:302-418` | source-verified |
| PPE stock and `ppeHazardFactor` reduce injury rolls | `labour-compliance.ts` (`buyPPE`, `ppeHazardFactor`); `labor-system.ts:329-332`, `labor.ts:120-121` | source-verified |
| Biosecurity/health sale gates live in `livestock-health.ts`/`livestock-sale-gate.ts` | `livestock-systems.md:13-17`; `engine/livestock-health.ts`, `engine/livestock-sale-gate.ts` | source-verified |
| `night_work` exposure blocks OWNER capabilities, with a personal recovery path | `owner-exposure.ts:14-20,52-76`; `labor-system.ts:212-230,318-386`; `dispatcher.ts:1037-1071` | source-verified |
| Worker injuries recover deterministically (`daysRemaining` decremented Nightly) | `labor-system.ts:727-733` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `assign_task` (injured worker rejected), `hire_worker` (`workersComp`, `certifications`), `manage_workforce action=run_round`, `buy_ppe` and `manage_livestock`/`husbandry_task` for vaccinate/dispose/vet (`tools/registry/animal-care.ts:219-226`). Schemas expose `workerId`, `covered`, `certifications`, `task`, `herdId`.
2. **Registration / availability predicate.** `assign_task` requires an employed hand; `buy_ppe` always available; `husbandry_task` requires a herd; no predicate on `manage_workforce`.
3. **Handler.** `assign_task` rejects `worker.injury !== undefined` (`labor.ts:789-795`); `hire_worker` validates certifications against `CERT_EXAM_IDS` (`labor.ts:202-222`); PPE handler buys stock; health chores call `recordCareTask` and the vaccinate cold-chain path (`animal-care.ts:294-298`).
4. **Engine mutation.** `rollInjury` writes `WorkerInjuryState` with severity/days (`labor-system.ts:136-166`); comp claim posts `insurance`/`cash` (`labor-system.ts:921-967`); PPE factor reduces ergonomic and incident rates (`labor-system.ts:120-146`).
5. **Scheduler / Night caller.** Worker injury roll is Night-only (`labor-system.ts:777-788`). Owner night-work hazard is rolled in `advanceOwnerWellbeingTick` (`labor-system.ts:318-367`). No worker-side night hazard runs.
6. **Persisted state + invariants.** `WorkerState.injury` (`labor.ts:33-34,4-8`); `extendedSystems.ownerExposure` (`owner-exposure.ts:37-50`); `workerSeams.workersCompCovered`.
7. **Observation / alert.** `WORKER_INJURY`, `WORKER_COMP_CLAIM`, `OWNER_INJURY` notices (`labor-system.ts:792-799,953-962,355-365`); `crewReadiness` shows fatigue but not injury/night exposure (`observe.ts:733-752`); owner view reports blocked capabilities (`community-welfare.md:53`).
8. **Ledger / NAV settlement.** Covered comp claim costs the deductible, uncovered costs the schedule (`labour-management.ts:786-795`); posted to `insurance`/`cash` once per injury (`labor-system.ts:934-953`).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial** (LW-03, LW-06), Observable **partial** (LW-08), Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-03 (High)** — night_work applied to owner rather than hired worker.
- **LW-06 (Medium)** — standing duties ignore injury/fatigue.
- **LW-10 (Medium)** — no reachable livestock-safety cert for invasive work.

Fix and regressions: `findings-and-fixes.md`.
