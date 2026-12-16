# Stage 1 - Discovery

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_owner_status` projects `ownerStatusPayload` with workload fields
  (`src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`, published via
  the observation `owner` slice, observe.ts:4649-4662, including
  `ownerHoursUsed`, `ownerHoursBudget`, `ownerHoursCap` from
  `ownerHoursForState`).
- `record_ancillary_income` is registered at order 59, phase `M/A/E`, domain
  `finance` (`src/farmbench/tools/registry/finance.ts`, finance.ts:2746-2752),
  so it is provider-visible.
- The tool description states the evidence requirement and the cap behaviour
  (finance.ts:2747-2751).

## What is broken or missing

- Nothing in the discovery surface states the 12-hour ancillary allowance, the
  per-phase caps (6,000/9,000/4,500 cents) or the 4,000,000-cent season cap.
  `get_owner_status` reports the wellbeing budget, not the ancillary cap, so an
  agent cannot plan around it before calling.
- The published `PHASE_CAP_CENTS` table is private to
  `src/farmbench/engine/ancillary-income.ts` (ancillary-income.ts:17-22); only
  `phaseAncillaryCapCents` exposes values at runtime.

## Fix

- Add an `ancillaryIncome` read to `get_owner_status` (or the tool schema
  description) publishing the owner-hour allowance and the phase/season caps.
