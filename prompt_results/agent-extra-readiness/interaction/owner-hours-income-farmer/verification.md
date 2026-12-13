# Verification - owner hours and ancillary income

## Fixed setup

- Project: `/workspace/farmer-bench`, current working tree.
- Seed: `--seed 1` (for any future probe).
- Ruleset: forced `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening: canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`).
- Horizon: 365 days / 1,460 ticks.
- Runtime: **not re-probed**.

## Verified (source-verified)

| Claim | Evidence |
|---|---|
| `get_owner_status` exposes workload/hours | `src/farmbench/tools/registry/observe.ts:1695-1710`; `src/farmbench/engine/wellbeing-system.ts:326-349`, `:389-426` |
| `record_ancillary_income` is registered provider-visible | `src/farmbench/tools/registry/finance.ts:2633-2641` |
| Wage pricing helper | `ancillary-income.ts:97-104`; used at `finance.ts:2863` |
| Owner-hour conflict helper | `ancillary-income.ts:87-94` |
| Conflict check is conditional | `finance.ts:2774-2782` |
| Custom path in the other settlement checks unconditionally | `custom-job-market.ts:209-215`, `:380-389` |
| Phase cap helper is stateless | `ancillary-income.ts:71-79` |
| Phase usage tracked only on the record path | `finance.ts:2891-2910`, `:3070-3077` |
| Season ledger on record path | `finance.ts:2897-2903`, `:3070-3076` |
| Season ledger on accept path is `jobs.settled` | `custom-job-market.ts:390-401` |
| Both paths use the same season cap constant | `ancillary-income.ts:33` |
| Two 12-hour constants | `finance.ts:167`; `custom-job-market.ts:35` |
| Ancillary settlement records no owner hours | grep: no `wellbeing`/`addOwnerHours` in `finance.ts` or `custom-job-market.ts` |
| Advice purchases do record owner hours | `tools/registry/info-common.ts:35-53`; `info-economy.ts:383`, `:532`, `:727`, `:1001`; `info-events.ts:77` |
| Owner-hours readout | `scheduler/capacity.ts:567-591` |
| Wage-only has no once-key | `finance.ts:2831-2846`; dispatcher idempotency `runner/dispatcher.ts:901-919` |
| Custom work evidence gate | `finance.ts:188-215`, `:2761-2773` |
| Cap truncation still posts real cash movement | `finance.ts:2944-3050` |

## Not verified

- Any runtime behavior of the six findings (see `runtime-evidence.md`).
- The 365-day season outcome / profitability.
- Whether the phase cap in practice binds before the season cap.
- Whether the duplicated 12-hour constants are referenced anywhere else.

## Queries used

```
rg "ownerHourConflict|offFarmWageCents|cappedAncillaryIncomeCents|seasonAncillaryRemainingCents|ancillaryDominanceGuard" src tests
rg "OWNER_ANCILLARY_HOURS_AVAILABLE|CUSTOM_JOB_OWNER_HOURS_AVAILABLE|customJobOwnerHours" src
rg "record_ancillary_income|completedHarvestWorkEvidence" src/farmbench/tools
rg "workedHoursToday|addOwnerHours|ownerHoursForState" src/farmbench
rg "ancillary|customJobMarket" src/farmbench/engine/state/types.ts src/farmbench/engine/custom-job-market.ts
rg "idempotencyKey" src/farmbench/runner/dispatcher.ts
```
