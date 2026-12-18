# Stage 3 — Best and worst time to hire: seasonal capacity windows

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, 4 crew-days at `ceil(40/10)`) · horizon 365 days / 1,460 ticks. Runtime not re-probed, so seeded draws are bounded analytically rather than computed.

**Stage verdict: Partially functional.** The seasonal model is real and observable, but the window is not conserved when capacity is actually consumed.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 3.1 | The weekly pool is a seeded draw of 60 × 0.85–1.15 (51–69 crew-days) keyed on service, week and year | source-verified | `contractor-capacity.ts#contractorPoolCrewDays` (142–163): `Math.max(1, Math.round(60 * (0.85 + 0.3*draw)))` |
| 3.2 | NPC demand is a Gaussian around week 31 with a 3-week spread | source-verified | `contractor-capacity.ts#contractorBookedShare` (171–196): `exp(-0.5*((week-31)/3)^2) * (0.55 + 0.45*noise)`, clamped 0..1 |
| 3.3 | At the exact peak the NPC share is 0.55–<1.0, so remaining capacity is 0–45% and can round to 0 | source-verified arithmetic | 3.1 + 3.2: booked = round(pool × share); share = 1 requires noise = 1, which `uniform` never returns, but rounding can still make booked = pool when share ≥ 1 − 0.5/pool (≈0.992 for pool 60) |
| 3.4 | Exhaustion returns the specific `CONTRACTOR_UNAVAILABLE` with a next available week, not an invisible queue | source-verified | `contractor-capacity.ts#bookContractor` (418–435); `hire-contractor.ts` (558–579, 726–747); refusal notice via `withContractorRefusalNotice` (80–105) |
| 3.5 | The 8-week quote surface and 8-week scan make the peak visible only once the agent is within 7 weeks of it | source-verified | `machinery.ts#contractorMarketView` (448–498), `hire-contractor.ts` (503–538, 172–197), `contractor-capacity.ts#nextWeekWithCapacityFor` (254–280) |
| 3.6 | Booked share and remaining crew-days are visible before committing | source-verified | `get_contractor_market` / `get_machinery_status` rows (`poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays`); observation `contractor.quotes.hauling` (`observe-views.ts:5716-5720, 5776-5783`) |
| 3.7 | Capacity consumed by one hire is conserved for the rest of the week | source-verified | **Fail**: immediate hires never persist drawdown (`hire-contractor.ts` 714–1316; `bookedCrewDaysForWeek` 113–140 reads only `scheduled`), and settled bookings are deleted (`coop-system.ts:1435-1437`) so the pool is released within the same week |
| 3.8 | Peak exhaustion is reachable and handled | source-verified | 3.3 + 3.4; with the agent's own live bookings added by `contractorAdjustedRemainingPct` (445–458) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `get_contractor_market` / `get_machinery_status` for discovery; `hire_contractor` for the booking. |
| Registration and availability predicate | As stage 1 (`M/A/E`, external labour). |
| Handler | `contractorMarketView` for reads; `hireContractorToolEntry` for booking. |
| Engine mutation | Weekly pool/seasonal share are pure reads; booking adds `scheduled` or posts immediate cost. |
| Scheduler/Night caller | `settleDueContractorBookings` removes due bookings; no weekly consumption ledger exists. |
| Persisted state and invariants | Live bookings are the only drawdown record; `maxContractorTerms` = 32 (`state/foundation-seams.ts:16`). |
| Observation/alert | `contractor.quotes.hauling` with `peakWeek: 31`; `contractor.bookings[]`. |
| Ledger/NAV settlement | Cost posts at settlement; pending cost is a NAV liability. |
| Exact source symbols | `contractorPoolCrewDays`, `contractorBookedShare`, `contractorWeekQuote`, `contractorRemainingCapacityPct`, `bookContractor`, `nextWeekWithCapacityFor`. |
| Evidence class | source-verified arithmetic; exact seeded draw for `audit-hauling-2026` not executed. |

## Detail

The persona question "best and worst time to hire" has a real shape in this model. On the opening 40-acre field (4 crew-days):

- **Off-peak (week 0, or after the post-harvest decay):** the Gaussian term is effectively zero, so booked share ≈ 0, remaining ≈ 100%, and the quote is the 700c/acre base → 28,000c locked cost. Capacity is abundant.
- **Peak (weeks 29–33):** the share is 0.55–<1.0 of a 51–69 crew-day pool, so booked crew-days are roughly 28–69 and remaining is 0–45%. The per-acre rate then runs from about 1,020c (share 0.55) through ~1,350c at the average share 0.775 to the 1,750c ceiling at share ≥ ~0.998. A 4-crew-day request can be refused outright when the pool rounds fully booked. Locked cost at the average peak is ~54,000c (⇔ 1,350 × 40).
- **Practical window:** grain cannot be hauled before harvest (weeks ~28–38), and the seasonal price is still near its peak at the start of that window. The best economic window for this recorded-only service is late in that range (weeks ~36–40), when the Gaussian has decayed (share ≈ 0.03–0.25) but grain is in the bin. That is also exactly when the real freight path is available, which is why the hire is dominated (stage 12).

The capacity model is correct as a *quote*, but not as a *stock*. Immediate hires never write a drawdown, and a settled booking is removed from `scheduled`, so a second hire in the same week sees the same remaining capacity. With the opening cash of 10,000,000c, the opening field's 28,000c base hire could be repeated ~357 times in one week while the 51–69 crew-day pool could only physically support 12–17 of them (4 crew-days each). That is HL-H1.

## Findings raised

- HL-H1 (High) — weekly crew-day drawdown is not durable.
- HL-M2 (Medium) — published `availableCrewDays`/`nextAvailableWeek` can exceed what the gate allows under standing > 50.
- HL-M3 (Medium) — cross-year bookings are not counted against the target year's pool at booking time.
- HL-M4 (Medium) — a multi-week booking is capacity-checked only for its first week.
