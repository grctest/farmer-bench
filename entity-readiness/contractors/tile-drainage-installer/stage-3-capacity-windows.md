# Stage 3 — Best and worst time to hire: seasonal capacity windows

Verdict: **Fully functional for the capacity model; partially functional for agent visibility.** Evidence class: **source-verified** arithmetic; absolute week-38 exhaustion is a source-derived possibility, not a runtime observation.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| Peak week 38, spread 3 weeks | `contractor-capacity.ts#PEAK_WEEK` 43, `#SEASON_SPREAD_WEEKS` 52; `#contractorBookedShare` 123–135 | source-verified | pass |
| Weekly pool = 12 × [0.85,1.15) | `contractor-capacity.ts#BASE_POOL_CREW_DAYS` 59; `#contractorPoolCrewDays` 90–107 (`0.85 + 0.3*draw` at 106) | source-verified | pass |
| Seeded Gaussian booked share | `contractor-capacity.ts:123–135` (`Math.exp(-0.5*z*z)`, `booked = seasonal*(0.55+0.45*noise)`) | source-verified | pass |
| Peak week can exhaust to 0% → `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts:235–241` (round(pool×share) → remaining 0 when share≈1), `bookContractor` 283–317; `contractorRate` throws for ≤0 at `commercial-helpers.ts:12–14` but quote guards at `contractor-capacity.ts:250–253` | source-verified (arithmetic) | pass (reachable for high-noise seeds) |
| Agent can see booked share / remaining capacity | `machinery.ts:206–233` (`remainingCapacityPct`, `poolCrewDays`, `bookedCrewDays`); `get_contractor_market` 856–869; `get_competitors` 1805–1811 | source-verified | pass for `get_machinery_status`; **partial** for `get_shared_market` (`TDI-H4`) |
| 9-week off-peak scan finds a slot | `bookContractor` 303–315 scans `weekIndex..weekIndex+8`; `nextWeekWithCapacity` 177–188; failure result carries `nextAvailableWeek` and handler returns it at `machinery.ts:1107, 1208` | source-verified | pass internally; **not exposed as a public read** (`TDI-L3`) |
| Too-late / too-early consequences are physical | `tile-drainage.ts#tileReopensField` 289–316 (frozen ground never reopens), `drainageTrafficabilityGain` 269–282, `stormTileBlowoutProbability` 403–442; `agronomy-field-weather.ts:127–199` | source-verified | pass **only if tile was installed** (`TDI-C1`) |

## Full trace

- **Public tool/action + exact schema:** `get_machinery_status` (quotes array, 8 weeks), `get_contractor_market` (weeks array, 8 weeks, `nextWeekWithCapacity`), `hire_contractor` (`startDay`/`bookOnly`, failure code `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`).
- **Registration / availability predicate:** as stage 1; `get_*` tools phase `*`, `hire_contractor` phase `M/A/E` and external-labour gated.
- **Handler:** `machinery.ts:190–303`, `851–882`, `894–1425`; `bookContractor` `contractor-capacity.ts:265–318`.
- **Engine mutation:** none from read tools; booking writes `state.scheduled` (`machinery.ts:1149–1164`).
- **Scheduler/Night caller:** capacity is recomputed from seed + `state.scheduled` each call (`contractorContext` 121–130, `bookedCrewDaysForWeek` 105–118); no persisted weekly pool counter. Night settlement removes the booking item (`coop-system.ts:500`).
- **Persisted state + invariants:** `scheduled` contractor_booking rows carry `quantity = crewDays`, `dueDay = startDay`, `productId = service` (`machinery.ts:1149–1159`); no dedicated invariant in `invariants.ts`, but generic scheduled invariants apply.
- **Observation / alert:** `market-system.ts:438–452` emits `CONTRACTOR_UNAVAILABLE` notice when `next.contractorCapacityPct <= 0` — that field is a *competitor-arena aggregate* (`competitor-arena.ts:221`, `custom-job-market.ts:488,538`), **not** the tiling week quote, so the alert is not the mechanism that reports week-38 starvation of `tiling`. The per-week `CONTRACTOR_UNAVAILABLE` is returned by the hire tool itself.
- **Ledger / NAV settlement:** none until a booking settles (stage 9).
- **Exact source symbols:** `contractor-capacity.ts:52, 59, 90–107, 115–136, 177–188, 235–241, 265–318`; `machinery.ts:206–233, 856–869, 1107, 1208`; `advanced-systems.ts:111–117, 1805–1811`; `market-system.ts:438–452`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **pass for capacity arithmetic** · Observable+recoverable **partial** (`TDI-H4`, `TDI-L3`) · Settled+durable **pass** · Repeatable+economical **pass**.

Findings: `TDI-H4`, `TDI-L3`; downstream effect gap `TDI-C1`.
