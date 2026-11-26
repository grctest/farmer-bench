# Stage 3 — Seasonal capacity windows (best and worst time to hire)

**Stage verdict: Partially functional.** The seeded Gaussian share, 40-crew-day pool and peak-week starvation are real and observable; peak exhaustion fails specifically. The 9-week scan is forward-only and reports an alternative week rather than rebooking, and the public market read ignores reputation-adjusted capacity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 40 base crew-days × 0.85–1.15 weekly | `contractor-capacity.ts:90-107` `contractorPoolCrewDays`: `round(base*(0.85+0.3*draw))`, base 40 at `:55-65`; seeded via `uniform(seed,'contractors',...)` | source-verified |
| Gaussian booked share, peak 16, spread 3 | `contractor-capacity.ts:115-136` `Math.exp(-0.5*((week-16)/3)^2)` times `(0.55+0.45*noise)` | source-verified |
| Booked share visible before commit | `contractor-capacity.ts:229-256` `contractorWeekQuote` returns `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `index`, `quotedRateCents`; published by `machinery.ts:206-233,856-868` | source-verified |
| 9-week scan / `CONTRACTOR_UNAVAILABLE` at 0% | `contractor-capacity.ts:303-317` loops `weekIndex..weekIndex+8` through `nextWeekWithCapacity` (`:177-188`); `machinery.ts:1100-1110` maps failure to `CONTRACTOR_UNAVAILABLE` | source-verified |
| Peak starvation is possible | At week 16 seasonal=1; booked share up to 1.0 → `remainingCapacityPct` 0 (`contractor-capacity.ts:134-149`), so `bookContractor` rejects (`:283-300`) | source-verified (arithmetic) |
| Scan finds an *earlier* slot | **No**: `nextWeekWithCapacity` scans from `fromWeek` forward only (`contractor-capacity.ts:184-187`) | source-verified |
| Observed capacity matches bookable capacity | **No** for `get_contractor_market`: raw quotes (`machinery.ts:857-863`) vs. reputation-adjusted booking (`machinery.ts:1093-1099`) | source-verified |
| Seeded pool reseeds across weeks/years | `uniform` stream addressed by `seed, 'contractors', weekIndex*7, phase coordinate` (`contractor-capacity.ts:98-104`); deterministic per `core/rng.ts` stream design | source-verified |

## Full trace

**Public tool/action + exact schema.** `get_machinery_status` (phase `*`, read-only) and `get_contractor_market` (phase `*`, read-only) return 8 weeks; `hire_contractor` books a chosen `startDay`/`bookOnly` window. No `weekIndex` argument is exposed — week is derived from `startDay` (`machinery.ts:1033-1046,1091`).

**Registration/availability predicate.** Both reads are always available (`machinery.ts:187,848` phase `*`); booking requires phase M/A/E and external labour allowed (stage 1).

**Handler.** `machinery.ts:206-233` computes adjusted remaining via `contractorAdjustedRemainingPct` (`:214-217`) and `nextAvailableWeek`; `machinery.ts:856-868` computes raw quotes. Booking calls `bookContractor` at `:1093-1099`.

**Engine mutation.** None from reads. Booking consumes a computed `crewDays` against the quoted pool via `contractorAdjustedRemainingPct` (`contractor-capacity.ts:327-340`), which applies `applyContractorBookings` (`:366-378`) and the reputation factor (`:385-400`).

**Scheduler/Night caller.** Night settlement at due day (`labor-system.ts:606-611`); no scheduler queue for an unavailable week — failure is synchronous and non-destructive.

**Persisted state + invariants.** Prior bookings reduce this farm's capacity through `bookedCrewDaysForWeek` (`machinery.ts:104-118`), which sums `quantity` for matching `service` and week; the cross-year/expiry defect CS-08 applies.

**Observation/alert.** `nextAvailableWeek` is in both read payloads; no notice is emitted on exhaustion (`observe-alerts.ts` maps no contractor code). `CONTRACTOR_UNAVAILABLE` is a domain rejection → `rejected` status (`tool-codes.ts:184,503-521`; `registry-types.ts:334-352`).

**Ledger/NAV settlement.** No cost at quote time; cost settles only if a booking reaches its due day (stage 9). No cash is consumed by an unsuccessful scan.

**Findings:** CS-05 (High), CS-08 (Medium).
