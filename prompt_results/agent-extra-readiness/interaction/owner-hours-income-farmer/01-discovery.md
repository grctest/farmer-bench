# Stage 1 - Discovery

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none (dispatcher probe skipped).
**Intent (committed-artifact):** `lat.md/community-welfare.md#Owner work capacity`,
`lat.md/enterprise-economics.md#Ancillary income`.

## Claim

`get_owner_status` exposes owner workload and hours, and
`record_ancillary_income` is provider-visible.

## Source trace (exact fields)

| Field | Current source |
|---|---|
| Schema | `get_owner_status`: no required args (`src/farmbench/providers/prompt.ts:204` lists `get_owner_status: []`). `record_ancillary_income`: closed fallback schema in `src/farmbench/tools/input-schema-fallbacks.json` includes `ownerHours`/`owner_hours`, `offFarmHours`, `wageCentsPerHour`/`wage_cents_per_hour`, `offerId`, `rateCents`, `units`, `work_order_id`, `machine_id`, `fuelCents`, `laborCents`, `wearCents`, `travelCents`, `daysLate`, `completed`, `clientId`. |
| Registry / availability predicate | `get_owner_status`: observe, order 71, phase `*`, read-only, no `available` predicate (`src/farmbench/tools/registry/observe.ts:1696-1712`). `record_ancillary_income`: finance, order 59, phase `M/A/E`, no `available` predicate (`src/farmbench/tools/registry/finance.ts:2755-2763`). Both admitted by `src/farmbench/tools/registry.ts#isAgentAdmitted` (`placeholder !== true && agentSafe !== false`, lines 962-964) and exported by `#providerVisibleTools` (968-970). |
| Handler | `get_owner_status` -> `ownerStatusPayload` (`wellbeing-system.ts:389-450`); `record_ancillary_income` -> finance.ts:2764-3234. |
| State mutation | None for `get_owner_status` (read-only). Settlement mutation is stage 2-5. |
| Ledger posting | None at discovery. |
| Observation | `ownerStatusPayload` outputs `score`, `band`, `slipRate`, `restDayRecommended`, `hoursWorked` (= `wellbeing.workedHoursToday`, line 418), `fatigue`, `stress`, `sleepDebt` (plus optional guardian-dog fields). The separate observation `owner` slice (`src/farmbench/engine/observe.ts:4650-4663`) additionally spreads `ownerHoursForState` -> `ownerHoursUsed`, `ownerHoursBudget`, `ownerHoursCap` (`scheduler/capacity.ts:549-567`). |
| Invariant | Read-only tools never mutate; provider-visible set equals the admitted registry set. |
| Evidence class | source-verified. |

## What works

- `get_owner_status` publishes workload (`fatigue`, `stress`, `sleepDebt`,
  `slipRate`, `restDayRecommended`) and hours (`hoursWorked`), satisfying the
  discovery requirement for workload and hours.
- The turn observation `owner` slice also publishes used/budget/cap owner
  hours from the single scheduler authority (`ownerHoursForState`), so an agent
  can see farm-work hours without a tool call.
- `record_ancillary_income` is registered with no `agentSafe: false` or
  `placeholder` flag and no state predicate, so it is provider-visible and
  callable in morning/afternoon/evening.

## What is broken or missing

- The `get_owner_status` **tool response itself** does not carry
  `ownerHoursUsed`/`ownerHoursBudget`/`ownerHoursCap`; those exist only on the
  separate observation `owner` slice. More importantly neither surface
  publishes the *ancillary* 12-hour allowance (`finance.ts:176`) or the
  phase/season caps (`ancillary-income.ts:17-22`, `:29`), so an agent cannot
  preflight an ancillary call against the bound that actually gates it (F4).
- `PHASE_CAP_CENTS` is private to `src/farmbench/engine/ancillary-income.ts`;
  only `phaseAncillaryCapCents` exposes a value at runtime.

## Fix

- Extend `get_owner_status` / `ownerStatusPayload` to publish the ancillary
  owner-hour allowance and remaining phase/season headroom from the single
  authority (see F4 in `findings-and-fixes.md`).

## Regression scenarios

- Positive: `get_owner_status` data includes `ancillaryOwnerHoursAvailable`
  and remaining phase/season headroom.
- Negative: current response is unchanged and still omits the ancillary bound;
  workload/hours fields remain present (this is why discovery is WORKS, not a
  finding at high severity).
