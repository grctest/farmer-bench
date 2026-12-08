# Stages 9, 10 and 11 — Engine hours/service/condition; cold start/lay-up/fuel/trafficability; combine setup/header/harvest loss

## Verdict
- Stage 9 (engine hours/service/condition): **Fully functional** at the source level (corrected in
  the enhancement pass: overdue service is a hard binding gate).
- Stage 10 (cold start/lay-up/fuel/trafficability): **Fully functional** at the source level.
- Stage 11 (combine setup/header/harvest loss): **Fully functional** at the source level (corrected:
  setting-window consumers and persisted loss are source-verified).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | service interval | `MACHINE_SERVICE_INTERVAL_HOURS = 100`, hours-to-service | machinery | condition/engine hours | machinery system | engine hours, last service | service readout | service cost | `machinery.ts:252,262,751,2018` | source-verified |
| 9 | condition decay | wear multiplier | machinery-system | condition decay | Night/tick | `machine.condition` | condition bands | repair cost | `machinery.ts`; `machinery-system.ts:450` | source-verified (symbols) |
| 10 | cold start | `COLD_WEAR_MULTIPLIER = 4`, `COLD_START_UPSET_PCT = 0.25` | machinery | extra wear/upset | tick | machine state | cold-start factor | cost | `machinery.ts:181,1491`; `machinery-system.ts:450` | source-verified |
| 10 | lay-up | `laidUp`, `layUpYearIndex`, protection helpers | machinery | lay-up state | Night | machine lay-up fields | `MACHINE_LAID_UP` | none | `machinery.ts:712-720`; `machinery-system.ts:2351-2563` | source-verified |
| 10 | fuel reserve | `FUEL_RESERVE_LOW_ALERT_CODE='FUEL_RESERVE_LOW'` | machinery | reserve check | tick | fuel level | `FUEL_RESERVE_LOW` | refuel | `machinery.ts:1363`; `machinery-system.ts:2273-2297` | source-verified |
| 10 | capability gate | `machineCapabilityGate` | scheduler | refuse | pre-bind | machine state | `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` | none | `scheduler/machine-capability.ts:275` | source-verified |
| 11 | header scope | `headerCoversCrop`, `headerCompatibilityForCrop`, `flowerHarvestHeaderAllowed` | machinery/application | refuse incompatible header | activation | header crop_scope | `IMPLEMENT_INCOMPATIBLE` | none | `machinery.ts:967`; `application-constraints.ts:1450,1478` | source-verified |
| 11 | combine settings | concave/fan/speed windows | machinery | loss factor | harvest completion | persisted loss on lot | loss readout | lot value | `harvest.ts:416`; `machinery.ts:1615-1681`; `crop-completion-harvest.ts:790-849` | source-verified (corrected) |

## Trace
Engine hours accrue against a published 100 h service interval; condition decays through use with a
cold-weather wear multiplier (`COLD_WEAR_MULTIPLIER=4`) and a cold-start upset fraction
(`COLD_START_UPSET_PCT=0.25`). Lay-up is a persisted per-machine state protected by shed structures,
and the capability gate refuses laid-up, cold-start or empty-fuel machines with specific codes. The
fuel reserve raises `FUEL_RESERVE_LOW`. Header crop scope is checked before harvest.

## Limits
- ~~Grounding is `condition <= 0`, not `< 40` (see MO-01). Overdue service is surfaced through
  hours-to-service arithmetic, but I did not find a hard binding block solely for overdue service;
  it is best described as condition-driven degradation. Marked Partial.~~
  **Correction (enhancement pass):** grounding is `< 40` via `machineGrounded`
  (`machinery.ts:636,705-706`; `machine-capability.ts:185`; `scheduler/index.ts:1631,1711`), and
  overdue service hard-blocks binding with `DUE_SERVICE` (`machine-capability.ts:246-256`), with
  Night auto-service at `machinery-system.ts:2614-2645`. MO-01 and MO-03 are invalidated.
- ~~Combine setting-window consumers and persisted harvest loss are listed as resolved in the
  prompt's post-remediation notes; I did not re-read every consumer. Marked committed-artifact for
  that row.~~ **Correction (enhancement pass):** the consumers are live -
  `combineSettingsInBounds` (`harvest.ts:416`) is checked at `registry-work-order-harvest.ts:83`
  and `registry-work-order-activation.ts:962`, and `combineRotorLossPct`/`crackedGrainDockPct`
  (`machinery.ts:1636-1681`) are applied to the lot at settlement
  (`crop-completion-harvest.ts:790-849`).
