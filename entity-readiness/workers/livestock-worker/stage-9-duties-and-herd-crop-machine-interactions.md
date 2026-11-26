# Stage 9 — Livestock-worker duties and interactions with herds, crops, machines and stakeholders

**Stage verdict: Partially functional.** All eleven chores reach real herd state through the care ledger, and bedding/night checks have real downstream effects, but the route differs from the prompt's assumption (`runNightDomainPasses` vs the livestock TickSystem) and some effects are conditional.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `CARE_TASKS` exactly matches feed/water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/dispose/vet | `care.ts:18-34` | source-verified |
| `recordCareTask` updates care ledger and `healthPct` by published health deltas | `care.ts:288-357`, `48-117` | source-verified |
| feed/water credit reserves from inventory | `animal-care.ts:277-289` (`creditCareReserves`) | source-verified |
| vaccinate/deworm/vet interact with health programme & withdrawal via `recordTreatment` | `animal-care.ts:294-340`; `livestock-health.ts`; `herd-health-programme.ts` | source-verified |
| `inspect`/`dispose` drive diagnostics/biosecurity and disposal clocks | `care.ts:97-116`; `livestock-husbandry.ts:499-505` | source-verified |
| `night_check`/`lambing_watch` halve unattended loss odds via `unattendedLossCoverFactor` | `task-assignments.ts:179-225`; `livestock.ts:470-476` | source-verified |
| Stale bedding (>7d) affects care health debit and litter welfare | `care.ts:248-251`; `livestock-tick.ts:427-448`; `livestock-welfare.ts:142-168` | source-verified |
| Care debit applies only when `!herdHasTickReserves` | `livestock-tick.ts:427-430` | source-verified |
| `buildObservation` exposes herd care reasons, not numeric bedding age or worker duty status | `observe-views.ts:1938-1964`; `observe.ts:783-794` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `husbandry_task` (`task`, `herdId`, optional `inventoryLotId`, `pathogen`) and `manage_livestock` care actions at `tools/registry/animal-care.ts:219-226`; `manage_workforce action=roster/run_round`; `assign_task` for `night_check`/`lambing_watch`; `schedule_health_programme`/`run_herd_diagnostic` (`tools/registry/herd-health.ts:50-105`).
2. **Registration / availability predicate.** `husbandry_task` requires a herd + `livestock` domain (`animal-care.ts:223-224`); health tools require a herd (`herd-health.ts:58`); `manage_workforce` always available.
3. **Handler.** `husbandry_task` validates task, cash; posts cost; calls `recordCareTask`, `creditCareReserves`, and the vaccinate cold-chain/diagnostic paths (`animal-care.ts:227-340`). `advanceStandingDuties` calls `recordCareTask` on attendance ≠ no_show (`workforce.ts:329-331`).
4. **Engine mutation.** Herd care ledger and `healthPct` (`care.ts:309-356`); feed/water reserve credits; treatment/withdrawal records; welfare score/premium (`livestock-welfare.ts`). Work orders are **not** created by care chores (`scheduler.md:11` explicitly notes this).
5. **Scheduler / Night caller.** Care chores bypass work-order capacity (`lat.md/scheduler.md:11`). Standing duties advance at Night via delegation; the physical bedding/health effect is applied in the `livestock` TickSystem before `labor` (`tick.ts:26-43`), not in `runNightDomainPasses`.
6. **Persisted state + invariants.** `HerdState.care` (`state/herd-state.ts`), bounded recent-task ledger (`MAX_CARE_TASK_RECORDS = 20`), validated by `invariants-livestock.ts` and care invariants.
7. **Observation / alert.** `get_herd_status` publishes care ages, neglect flag, reasons (`livestock.md:11`, `foundation.ts:290`); `herdCare.due` includes `bedding`; cold-wet/livestock alerts name `manage_livestock` (`observe-alerts.ts:988-1004`).
8. **Ledger / NAV settlement.** Care costs post to feed/utilities/bedding/repairs/veterinary/professional_fees/losses (`care.ts:127-140`); herd condition delta lands in NAV (`scoring.ts:293-443`).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial** (LW-11), Observable **partial** (LW-08), Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-11 (Medium)** — bedding effect conditional; not a universal >7-day welfare issue.
- **LW-08 (Medium)** — no numeric bedding age / duty status in the agent view.

Fix and regressions: `findings-and-fixes.md`.
