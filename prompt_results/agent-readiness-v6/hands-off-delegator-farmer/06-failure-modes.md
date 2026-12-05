# Stage 6 — Failure modes

Public tools: `assign_task`, `delegate_work_order`, `rest_until_fit`,
`hire_worker` (urgent cover), `get_owner_status`/`get_observation`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night caller | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Executed | critical unreviewed failure: `advanceDelegationNight` marks overdue critical, unreviewed, non-auto-verified tasks `failed` (`delegation.ts:441-463`) and records `ISSUE_FOUND/unreviewed_critical` (`:478-490`) | — | `createLaborSystem`Runs delegation **before** payroll (`labor-system.ts:952-957`) using just-failed ids (`:958-973`) | owner-only farms still run domain passes (`runNightDomainPasses:818-856`, delegation guard `:826`) | task status + verification outcome | `failedReviewTaskIds` + `reviewWithheldCents` in performance readout | `failedReviewWithholdingCents` escrows wages (`engine/labor.ts`, consumed `labor-performance.ts:142-146`); release only via owner-ok reopen (Stage 5) | `engine/delegation.ts#advanceDelegationNight`, `engine/labor.ts#failedReviewWithholdingCents` | SV — pass |
| Executed | owner-unavailable recovery: `isOwnerUnavailable(injury, lifecycle)` gates scheduler/capacity/hiring premium (`scheduler/index.ts:292,879,2079`; `registry/labor.ts:578` urgency premium) | `rest_until_fit` owner-only (`labor.ts:842-873`), dispatcher-special (`dispatcher.ts:1517-1559`) | `ownerRecoveryGuidance` alternatives (`wellbeing-system.ts:826-843`) | nightly owner wellbeing tick | injury/lifecycle seams | `get_observation` readiness alternatives (`observe.ts:2972,3549`) | urgency premium priced at hire (read in handler `:578`) | SV — pass for guidance/premium |
| Partial | night-emergency cover: `resolvePersistedNightEmergencies` (`labor-system.ts:762-815`) triggers only `burst_pipe` (active burst) and `cooler_failure` (live event) when `labourReserve` exists; calls `resolveNightEmergency` (`labour-management.ts:273-326`) once per kind/day | reserve set via labour tool (`registry/labor.ts:1538,1562`) | direct tool path also calls it (`labor.ts:1625-1662`) | called from `runNightDomainPasses:854` | bond draw persisted, notice `NIGHT_EMERGENCY_COVERED/UNCOVERED` | enablingTool named `resolve_night_emergency` | uncovered: repair bill / stock / product loss fields **computed but only copied** — Night path posts bond draw + notice, no stock/product debit in this function | SV — **partial, H88-03 Medium** |
| Reachable | `night_calving` kind: engine defaults `stockLostHead=1` uncovered (`labour-management.ts:287-290`) but Night persisted path never triggers that kind | manual tool can resolve it | — | no Night trigger found by grep | — | — | — | SV — partial (same H88-03) |

## Trace

Reconciliation with the prompt footer: `resolveNightEmergency` **does** have a
Night caller today (`labor-system.ts:785` inside
`resolvePersistedNightEmergencies`, invoked at `:854`). The still-open defect
is scope, not dead code: calving emergencies — the failure mode most relevant
to an absent owner — never auto-trigger, and the uncovered loss amounts for
burst/cooler are notice text, not postings, in the Night path. Blocked
capabilities, hire prerequisites, and urgency premiums are otherwise
observable and non-destructive (rejection returns original state in
`assignReport`/`delegateWorkOrder`/`verifyTask`).

**Stage verdict: Partially functional (H88-03).** Runtime not re-probed.
