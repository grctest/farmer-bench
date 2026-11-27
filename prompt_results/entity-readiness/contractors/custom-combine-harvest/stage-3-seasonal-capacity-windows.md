# Stage 3 — Best and worst time to hire: seasonal capacity windows

Stage 3 asks whether the week-30 peak, 3-week Gaussian spread and 24 × 0.85–1.15 crew-day pool create a visible capacity window that starves at the harvest peak regardless of price, with an actionable `CONTRACTOR_UNAVAILABLE` fallback. Verdict: **functionally present but economically mis-scaled and inconsistently published** — the curve is live and price cannot buy capacity, but the two read tools disagree on remaining capacity and the charged per-acre figure is 10× below the published base (CCH-06, CCH-03). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | Both read tools publish 8-week quote arrays |
| Reachable | Pass | Quotes are phase `*` and use state-derived reputation/owner bookings in one tool |
| Executed | Pass | `contractorBookedShare`, `contractorPoolCrewDays`, `nextWeekWithCapacity` are called by live code |
| Effective | Partial | Capacity curve effective in `bookContractor`; quote readback disagrees between tools |
| Observable + recoverable | Partial | `nextAvailableWeek` provided on failure; no maturity/capacity reconciliation alert |
| Settled + durable | N/A at this stage | Covered in stage 9 |
| Repeatable + economical | Partial | Deterministic by seed+week; not reseeded by year (CCH-12) |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Pool = 24 × (0.85 + 0.3·draw), floored at 1 | `contractor-capacity.ts#contractorPoolCrewDays:90-107` | source-verified | pass |
| E2 | Booked share is Gaussian around week 30 with 3-week spread | `contractor-capacity.ts#contractorBookedShare:115-136` | source-verified | pass |
| E3 | Remaining capacity is clamped 0–100 | `contractor-capacity.ts#contractorRemainingCapacityPct:139-150` | source-verified | pass |
| E4 | Quote rises with booked share, capped 2.5× | `commercial-helpers.ts#contractorRate:8-18`; `contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE:68` | source-verified | pass |
| E5 | Agent can see booked share before week 30 | `machinery.ts:206-233` (8 weeks of `bookedCrewDays`/`remainingCapacityPct`); `machinery.ts:856-869` | source-verified | pass |
| E6 | `CONTRACTOR_UNAVAILABLE` at 0% with next available week | `contractor-capacity.ts#bookContractor:278-317`; `machinery.ts:1100-1109`, `1201-1210` | source-verified | pass |
| E7 | Price cannot buy capacity | `bookContractor:265-318` (`offeredRateCents` never used); `machinery.ts:1093-1099` does not pass it | source-verified | pass |
| E8 | Read-tool parity for remaining capacity / next week | `machinery.ts:214-232` vs `857-867` | source-verified | fail (CCH-06) |
| E9 | Early booking into low-share week gets real capacity | `bookContractor:278-299` success branch | source-verified | partial (real capacity but future harvest path broken per stage 2) |
| E10 | Peak starvation is possible | Gaussian peak ≈1 → bookedCrewDays ≈ pool → remaining 0; `bookContractor` failure branch | source-verified (arithmetic) | pass |
| E11 | Season quote stable across years | `contractorPoolCrewDays` takes no year; `machinery.ts#bookedCrewDaysForWeek:105-118` ignores `dueYearIndex` | source-verified | drift (CCH-12) |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (phase `*`, generated closed schema) returns `contractor: { weekIndex, quotes[] }` with `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `baseRateCents`, `quotedRateCents`, `index`, `nextAvailableWeek` (`machinery.ts:221-238`). `get_contractor_market` returns `{ firstWeek, weekCount: 8, quotes: [{service, weeks[], nextWeekWithCapacity}], contractorScore, cancellationPct }` (`machinery.ts:870-881`).
- **Registration / availability predicate.** `registry.ts#TOOL_REGISTRY:380`, `#providerVisibleTools:520`, `#availableToolsForState:498`; no phase lock on reads.
- **Handler.** Quote producers are pure (`contractor-capacity.ts:90-174`, `:229-256`); `get_machinery_status` applies `contractorAdjustedRemainingPct` with state-derived `bookedCrewDays` and reputation (`machinery.ts:214-217`, `contractorContext:121-130`); `get_contractor_market` does not (`machinery.ts:857-859`).
- **Engine mutation.** None; capacity consumption occurs only through `bookContractor` (stage 4).
- **Scheduler / Night caller.** Future-window bookings are consumed at Night by `coop-system.ts#settleDueContractorBookings` via `labor-system.ts#runNightDomainPasses:606` — but with no harvest effect (stage 2).
- **Persisted state + invariants.** Agent's own drawdown is derived from `state.scheduled` `contractor_booking` items (`machinery.ts:110-117`); items persist across ticks and years, with uniqueness checked by `invariants.ts#assertUniqueIds:829-831` but no capacity invariant.
- **Observation / alert.** `CONTRACTOR_UNAVAILABLE` result carries `nextAvailableWeek` (`machinery.ts:1107`, `1208`) and `bookContractor` computes it with a 9-entry binary scan (`contractor-capacity.ts:303-317`).
- **Ledger / NAV settlement.** Quotes are non-posting; charged rate derives from `contractorQuotedRateCents` but is divided by 10 at the handler (`machinery.ts:1111`, `1212`) — see CCH-03.
- **Exact source symbols.** `contractor-capacity.ts#contractorPoolCrewDays#contractorBookedShare#contractorRemainingCapacityPct#contractorQuotedRateCents#regionalContractorIndex#nextWeekWithCapacity#contractorWeekQuote#bookContractor#contractorAdjustedRemainingPct`; `tools/registry/machinery.ts#get_machinery_status#get_contractor_market#contractorContext#bookedCrewDaysForWeek`.
- **Evidence class.** All source-verified, including the arithmetic impossibility that a Gaussian booked share of 1 leaves zero crew-days. Committed-artifact intent: `lat.md/machinery-labor.md:43-47`. Runtime behavior **not re-probed**.

## Findings

CCH-06 (Medium), CCH-03 (High), CCH-12 (Low). Fixes and regression scenarios are in `findings-and-fixes.md`.
