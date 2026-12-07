# Stage 1: Discovery

Confirm `get_owner_status` exposes workload and hours and
`record_ancillary_income` is provider-visible.

**Verdict: Functional, with an observability gap.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_owner_status` (`tools/registry/observe.ts:1700-1712`), `record_ancillary_income` (`tools/registry/finance.ts:2383-2388`) |
| Registration/availability | Both registered; `record_ancillary_income` phase `M/A/E`, no prerequisite |
| Handler | `ownerStatusPayload` (`engine/wellbeing-system.ts:389-...`); finance handler (`finance.ts:2389`) |
| Engine mutation | `get_owner_status` is read-only; the income tool mutates ledger/ancillary state |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | Reads `extendedSystems.wellbeing`; writes `extendedSystems.ancillary` |
| Observation/alert | `hoursWorked`, `fatigue`, `stress`, `sleepDebt`, `band`, `slipRate`, `restDayRecommended` (`wellbeing-system.ts:325-349`, `:400-424`) |
| Ledger/NAV | None for the status tool |
| Source symbol | `src/farmbench/tools/registry/observe.ts#get_owner_status`, `src/farmbench/tools/registry/finance.ts#record_ancillary_income` |
| Evidence class | source-verified |

## What works

- Owner workload and hours worked are exposed, and the income tool is visible
  to the provider.
- Owner fatigue is an operational readout; no personal-life lifecycle events are
  modeled, matching `lat.md/community-welfare.md#Owner wellbeing`.

## What is broken or missing

- `get_owner_status` does not publish the 12-hour ancillary allowance or the
  remaining hours, so the agent cannot see the bound it must respect (F04-4).

## Fix

See F04-4.
