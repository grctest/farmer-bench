# Gate 02 — Reachable

Pass criteria: `availableToolsForState`, active-domain / opening-state prerequisites, phase
locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive
without hidden state or caller-forged values.

| Requirement | What the source does | Evidence |
|---|---|---|
| Role accepted | `hire_worker` accepts `role = 'livestock'` and maps it to wage band `livestock` | source-verified |
| Wage band enforced | handler clamps/refuses anything outside `catalog/data/labour/labour.json` (`1600`–`2800c`); `WAGE_OUT_OF_BAND` | source-verified |
| Hire cost | $50 cash debit (`HIRING_COST_CENTS`) with `INSUFFICIENT_FUNDS` guard | source-verified |
| Tool visibility | `hire_worker` gated by `externalLaborAllowed(state)`; delegation tools hidden until a hire exists | source-verified |
| Specialty reachability | `manage_workforce specialty` refuses below `WORKER_SPECIALTIES[*].minSkill` (`SKILL_TOO_LOW`) | source-verified |
| Roster reachability | `setStandingDuty` rejects unknown worker, skill/specialty blocker, unavailable hand, invalid interval | source-verified |
| Capacity | `capacityResourcesForState` counts employed crew; `resolveOverheadReserveHours` subtracts `dutyHoursReservedForState` | source-verified |
| Inventory | `feed` requires a kg ration lot (`PREREQUISITE`, `order_input`); `water` requires the `water_system` structure | source-verified |
| Cash | `runDutyRound` checks `cashCents < costCents` (`INSUFFICIENT_FUNDS`); **the Night completion does not** (LW-01) | source-verified |
| Certifications | herd-health programme and routine-husbandry enforce `vet_assistant`/`livestock_safety`; the duty blocker does not (LW-02) | source-verified |
| Lights | no `nightLights` prerequisite on night chores (LW-05) | source-verified |
| Hire-market honesty | `get_hire_market` publishes raw asks that can exceed the band (LW-07) | source-verified |

Verdict: **partial** — the ordinary path is reachable; cash, certification and light
prerequisites have the gaps above (LW-01, LW-02, LW-05, LW-07).
