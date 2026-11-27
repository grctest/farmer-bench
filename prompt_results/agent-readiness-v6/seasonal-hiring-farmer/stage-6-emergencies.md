# Stage 6 — Emergencies — seasonal-hiring farmer

## Stage verdict

Partially functional.

## Scope

`set_labour_reserve` and `resolve_night_emergency` must expose `onCallHead`/`bondCents`, published emergency kinds, hours/wage/loss outcomes, phase contract, Night callers, bond accounting and owner-unavailable alternatives (`assign_task`, `delegate_work_order`, `rest_until_fit`) with urgency premiums.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `set_labour_reserve`/`resolve_night_emergency` in `laborToolEntries` `registry/labor.ts:1024`,`:1107`, phase M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `onCallHead`, `bondCents`, kind/hours/wage keys admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, cash/bond gate | Enforced | source-verified |
| Handler | `setLabourReserve` `labour-management.ts:178`; `resolveNightEmergency` `:247` | Real handler | source-verified |
| Engine mutation | `reserveDrawCostCents` `:203`; bond and loss结算 | Mutates cash | source-verified |
| Scheduler / Night caller | no Night hazard generator; resolver only via tool | Missing | source-verified |
| Persisted state / invariants | reserve bond seam | Guarded | source-verified |
| Observation | owner alternatives via `ownerRecoveryGuidance` `wellbeing-system.ts:494` | Observable | source-verified |
| Ledger / NAV / scoring | `URGENCY_HIRE_PREMIUM_CENTS` `labor.ts:61` on owner-unavailable hire | Settled | source-verified |

## Positive path

A reserve can be posted with `onCallHead`/`bondCents`; a caller-invoked `resolve_night_emergency` draws the bond through `reserveDrawCostCents` and settles a priced loss/wage. Owner-unavailable hire adds `URGENCY_HIRE_PREMIUM_CENTS`, and `ownerRecoveryGuidance` names alternatives in observation and dispatcher.

## Negative / guard path

There is no seeded Night hazard generator that calls `resolveNightEmergency`; the resolver is reachable only by a direct tool call in M/A/E, so the advertised "Night emergency" has no automatic trigger. No runtime probe verified a covered-versus-uncovered loss.

## Exact citations

- `src/farmbench/tools/registry/labor.ts` (`:61`, `:1024`, `:1107`)
- `src/farmbench/engine/labour-management.ts#setLabourReserve` (`:178`)
- `src/farmbench/engine/labour-management.ts#resolveNightEmergency` (`:247`)
- `src/farmbench/engine/labour-management.ts#reserveDrawCostCents` (`:203`)
- `src/farmbench/engine/wellbeing-system.ts#ownerRecoveryGuidance` (`:494`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-06 | Info | Emergency resolver is caller-invoked only; no Night hazard generator calls it. |
