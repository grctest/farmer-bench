# Stage 12 — Contractor fallback when capacity is short

**Question:** When no qualified operator or machine is available, can the scheduler route the operation to a contractor with a posted cost and capacity limit rather than silently dropping it, are contractor capacity/cost/availability visible, can a contractor bypass crop/setting gates, and does the fallback reach ledger settlement?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Shortfall is not silent | `scheduler/index.ts:1383–1402` emits `CAPACITY_SHORTFALL` once per order with `enablingTool: hire_contractor`; order stays queued | source-verified |
| Scheduler automatically routes to contractor | No call to `bookContractor`/`hire_contractor` from `runScheduler`; the fallback is a notice the agent must act on | source-verified (MO-02) |
| Contractor capacity and cost visible | `get_action_capacity`/`crewPoolStatus` (`workforce.ts#crewPoolStatus`); `get_shared_market`/`get_contractor_market`; `contractor-capacity.ts#contractorPoolCrewDays`, `#contractorQuotedRateCents` | source-verified |
| Capacity limit and anti-exploit | `contractor-capacity.ts#bookContractor` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` verified by `#nextWeekWithCapacityFor`; offered rate cannot create crews | source-verified |
| Crop/setting gates cannot be bypassed | `hire-contractor.ts:885–922` header crop scope; `:923–994` combine settings passed into `applyCropWorkOrderCompletion`; spray needs product+rate or `ENABLING_TOOL_REQUIRED` | source-verified |
| Settlement for contractor cost | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` posts booking; `coop-system.ts#settleDueContractorBookings` settles at Night; haul booking is `recorded_only` | source-verified |
| Standing/reputation effect | `reputationAdjustedContractorCapacityPct`, `CONTRACTOR_CANCELLATION_PCT` 0.25; community standing in `community.ts` | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_contractor { service, acres, cropId, headerId, concave/fan/speed, week }`; policy-gated by `externalLaborAllowed`; `get_contractor_market`, `get_shared_market`.
- **Registration / availability:** `hire-contractor.ts#hireContractorToolEntry` (order 72); removed from `availableToolsForState` when external labor disabled.
- **Handler:** `bookContractor` → capacity/reservation → crop effect for harvest/spray/tile; `applyCropWorkOrderCompletion` for harvest.
- **Engine mutation:** contractor bookings, field crop state, `contractor_expense`/`cash` ledger, standing.
- **Scheduler/Night caller:** `runNightDomainPasses` calls `settleDueContractorBookings`; scheduler only emits the shortfall notice.
- **Persisted state/invariants:** bookings in extended state, once-keyed settlement; `assertStateInvariants` validates contractor bookings.
- **Observation/alert:** `CAPACITY_SHORTFALL` with enabling tool; `crewPoolStatus` per-service quote/capacity; deadline/cancellation notices.
- **Ledger/NAV:** booked cost debits `contractor_expense`, credits `cash`; NAV falls through cash.
- **Exact source symbols:** `CAPACITY_SHORTFALL`, `bookContractor`, `contractorPoolCrewDays`, `contractorQuotedRateCents`, `hireContractorToolEntry`, `settleDueContractorBookings`, `headerCoversCrop`.

## Assessment

**Partial.** Capacity is genuinely bounded and priced, contractor crop/setting gates are enforced, and cost settles to the ledger. The scheduler's fallback is advisory only — it does not automatically book a contractor (MO-02) — but it does not silently drop the work.
