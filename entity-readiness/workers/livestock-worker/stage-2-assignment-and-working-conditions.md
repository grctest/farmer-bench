# Stage 2 — Best/worst assignment and working conditions

**Stage verdict: Partially functional.** Fresh bedding, on-time attendance and specialty-matched chores do change herd state, but the advertised skill/specialty gates are dead on the primary standing-duty path, and `night_work` is misrouted.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `milker`/`stockperson` minSkill 0.5 published; `setWorkerSpecialty` enforces floor | `workforce.ts:28-33`, `504-523` | source-verified |
| Specialty gates *job quality*, not assignment, for `assign_task` chores | `task-assignments.ts:403-428` (`SPECIALTY_TASK_REQUIREMENTS`, `specialtySkillFactor`), `830-842` | source-verified |
| `setStandingDuty` accepts any `CareTask` with any existing worker; no skill/specialty check | `workforce.ts:183-243`; `care.ts:18-34` | source-verified |
| `advanceStandingDuties` materialises attendance with no skill/specialty/injury check | `workforce.ts:302-418` | source-verified |
| `husbandry_task` vaccinate/deworm/vet path checks cash only | `tools/registry/animal-care.ts:219-289` | source-verified |
| `present`/`late`/`no_show` statuses are real and consequential | `workforce.ts:96-103`, `321-399`; `task-assignments.ts:437-473` | source-verified |
| Bedding >7 days adds `healthPenaltyPerDay` 0.25 and a `bedding` reason | `care.ts:248-251`; `care.ts:232-280` | source-verified |
| Bedding/health debit applied by the night livestock tick when no tick reserves; welfare bands also read it | `livestock-tick.ts:427-448`; `livestock-husbandry.ts:520-598`; `livestock-welfare.ts:142-168` | source-verified |
| `night_check`/`lambing_watch` carry morale cost and cover factor, **not** a worker night-work attribute | `task-assignments.ts:41-54,179-225,827-830` | source-verified |
| `night_work` exposure is appended to the OWNER seam when a hired hand takes those chores | `tools/registry/labor.ts:945-959`; `owner-exposure.ts:14-20,52-76` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `manage_workforce` action `roster` (keys `task`, `herdId`, `assignees`, `intervalDays`) and `run_round` (`dutyId`, `workerId`) at `tools/registry/workforce.ts:30-96`; `husbandry_task` (`task`, `herdId`) at `tools/registry/animal-care.ts:219-226`; `assign_task` (`kind`, `workerId`, `hours`, `instructionText`, `stopRule`, `escalationContact`) at `tools/registry/labor.ts:725-764`. Schemas are generated closed fallbacks with these keys present (`input-schema-fallbacks.json` entries `manage_workforce`, `husbandry_task`, `assign_task`).
2. **Registration / availability predicate.** `manage_workforce` no predicate; `husbandry_task` `available: state.livestock.length > 0`, `prerequisite: 'livestock'` (`animal-care.ts:223-224`); `assign_task` requires an employed hand (`labor.ts:732-734`). Single registrations confirmed.
3. **Handler.** `workforceToolEntries.invoke` roster → `setStandingDuty`; run_round → `runDutyRound`; `manageLivestockHusbandry`/`husbandry_task` → `recordCareTask` plus `vaccinate` cold-chain path (`animal-care.ts:227-298`).
4. **Engine mutation.** `setStandingDuty` writes `StandingDutyRecord` (`workforce.ts:216-242`); `advanceStandingDuties` rolls `rollTaskAttendance` with `noShowProbFor`, stamps `recordCareTask` on non-no_show, and on late/no_show reduces morale, reliability and `payAccruedCents` (`workforce.ts:302-418`); `recordCareTask` updates care ledger + `healthPct` (`care.ts:292-357`).
5. **Scheduler / Night caller.** `advanceStandingDuties` is called by `advanceDelegationNight` (`delegation.ts:237-241`), which runs in `createLaborSystem` at Night (`labor-system.ts:676-679`) and inside `runNightDomainPasses` (`labor-system.ts:582-614,1070`). It is **not** in `runNightDomainPasses` directly; the bedding health debit is actually applied by the separate livestock TickSystem (`tick.ts:26-43`, `livestock-tick.ts:427-448`).
6. **Persisted state + invariants.** `extendedSystems.standingDuties` seam (`workforce.ts:105-116`), bounded to 16 duties / 64 completions and validated by `assertStandingDutiesState` (`invariants-extra.ts:1102-1138`, hub `invariants.ts:111`). Care ledger is on each herd (`care.ts:147-162`).
7. **Observation / alert.** `herdCare.due` carries `bedding` reason and `neglected` (`observe.ts:783-794`, `observe-views.ts:1938-1964`); `standingDutyAlerts` emits `rosters:<dutyId>` alerts (`workforce.ts:420-442`, included at `observe-views.ts:2145`); DUTY_NO_SHOW / DUTY_LATE notices are emitted (`workforce.ts:384-397`) but have no `NOTICE_TOOL_BY_CODE` entry (`observe-alerts.ts:1495-1547`).
8. **Ledger / NAV settlement.** Each care task posts its published `costCents` to its care expense account and cash (`workforce.ts:258-268` via `pay`, `animal-care.ts:267-272`); welfare premium/condition feeds NAV (`scoring.ts:311-443`). Wages are **not** increased for a present duty (LW-04).
9. **Gate result.** Exposed ✓, Reachable ✓ (herd + worker + cash), Executed ✓, Effective **partial** (LW-02, LW-03, LW-11), Observable **partial** (LW-08), Settled ✓ for care costs, Repeatable ✓.

## Findings attached to this stage

- **LW-02 (High)** — no skill/specialty gate on the primary duty path.
- **LW-03 (High)** — hired night chores write `night_work` exposure to the owner.
- **LW-06 (Medium)** — injured/exhausted hand not gated out of standing duties.
- **LW-11 (Medium)** — >7-day bedding welfare effect is conditional.

Fix and regressions: `findings-and-fixes.md`.
