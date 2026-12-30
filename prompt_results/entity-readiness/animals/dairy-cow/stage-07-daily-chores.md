# Stage 7 — Daily chores: best and worst

## Scope

`CARE_TASK_SPECS` should expose milking, TMR feeding, water checks, tank checks,
health observation and breeding as bound chores; each must bind qualified crew
capacity, mutate persisted state and charge wages once. 2x vs 3x milking must
change both labour cost and mastitis hazard.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Chore specs | `engine/care.ts#CARE_TASK_SPECS`: `milking` (1 h, wageAccount `wages`, dutyId `milk`), `tank_check`, `breeding`, `feed` (0.5 h), `water` (0.25 h), `inspect`, `vet`, `clean`, etc. | source-verified |
| Bound crew | `tools/registry/animal-care.ts#husbandry_task`: resolves primary operator (employed/rested/daily cap/skill), `SPECIALTY_FOR_CARE_TASK`, phase `crewHours` via `phaseCapacity`, one claim per task/phase (`careTaskClaimedThisTick`) | source-verified |
| Wage once | `bindChoreCrew` + `payCost` post the wage once on the bound worker; owner (`W-owner`) is unpriced; insufficient funds returns `INSUFFICIENT_FUNDS` | source-verified |
| State mutation | `recordCareTask` + `creditCareReserves` (feed/water reserve credit) persisted; blocked returns `PRECONDITION_FAILED` with enabling tool and does not charge | source-verified |
| Milking compile | `manage_livestock action=collect` requires `milking_parlor` or robotic milker; checks parlor serviceability/stalls/session (`PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`), picks a qualified `milker` seam or owner, charges `milkingWageHours` once per herd-day (`milkingWagePaidOrdinal`) | source-verified |
| 2x vs 3x | `manage_livestock action=set_milking timesPerDay: 2|3` persists `milkingsPerDay`; 3x multiplies yield 1.15, mastitis draw 0.004→0.008, and `parlorMilkingHours(head, times)` scales labour 1.5× | source-verified |
| Chore ledger gap | `husbandry_task task=milking` only records care/charges wages — it does not milk; `collect` does not `recordCareTask('milking')` | source-verified |
| Description gap | `manage_livestock` description omits `set_milking` and `dry_off`; `husbandry_task` description omits `milking`, `tank_check`, `breeding` | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `husbandry_task`, `manage_livestock`, `set_milking` reachable | source-verified |
| Reachable | pass — owner path or hired specialist; parlor + cooler prerequisites surfaced | source-verified |
| Executed | wired — `collect` mutates milk/wear/wage; `husbandry_task` mutates care/reserves | source-verified |
| Effective | partial — 2x/3x changes labour + mastitis; milking chore is record-only (F-07) | source-verified |
| Observable / recoverable | pass — blocked chores return `enablingTool` and free capacity | source-verified |
| Settled / durable | pass — wages posted once per herd-day / per phase claim | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-07 (Medium):** the milking chore is record-only and the real collect path
  does not record the milking care duty, so the chore ledger can disagree with
  actual milking.
- **F-11 (Low):** accepted dairy actions/chores are missing from tool
  descriptions.
- Note: `set_milking` is the lever that raises 3x mastitis hazard; because it
  is not described it is easy to miss.

**Stage outcome:** source-verified as implemented; chore/production split open.
