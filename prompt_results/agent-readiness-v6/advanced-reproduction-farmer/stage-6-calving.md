# Stage 6 — Calving

**Stage verdict: Partially functional.** Assisted conceptions enter the same live gestation/birth path as natural breeding exactly once: Night `advanceHerdGestation` advances `daysBred`, a calving adds integer head, and `recordHerdBirth` reserves colostrum; the `forecastOnly` ET row is not a birth authority. The stage is not fully functional because the donor-genetics stamp set by embryo transfer is never cleared (ARF-H1) and calving adds head without book value, so NAV does not settle the calf crop of a purchased breedable herd (ARF-H2).

## Public surface and exact schema

| Item | Value | Evidence class |
|---|---|---|
| External tools | none at birth time — `end_day`/`end_phase` clock tools advance Night; birth is a Night system effect | source-verified |
| Gestation authority | `livestock-breeding.ts#advanceHerdGestation` (called from `livestock-tick.ts:783`) | source-verified |
| Birth/colostrum | `livestock-nutrition.ts#recordHerdBirth` (called from `livestock-tick.ts:1867`) | source-verified |
| Read-back | `get_herd_status` detail views expose `breeding`, `calvingDue` (`observe-views.ts#herdDetailView` 4042–4058) | source-verified |

## Complete trace

- **Scheduler / Night caller:** `advanceHerdForTick` (livestock-tick.ts:727) calls `advanceHerdGestation(herd, context.completedClock.phase, {seed, yearIndex, day, tMaxC, rhPct})` at line 783; `calved` is detected as `gestation.head !== undefined` (790). The `recordHerdBirth` call at 1867 passes `Math.max(1,birthGain) * COLOSTRUM_LITRES_PER_CALF` (or 0 on a dystocia calf loss).
- **Gestation / loss:** `advanceHerdGestation` (livestock-breeding.ts ~250–340) uses `BREEDING_WINDOWS` (cow 283 d, ewe 147 d) via `advanceGestation`; on calving it rolls `gestationLossProbability(herd, tMaxC, rhPct)` (357–373: 0.01 baseline + condition/health/disease + `thiConceptionPenalty`, capped 0.25) against `uniform(seed,'livestock',day,rngPhaseCoordinate(year,'night','gestation',herd.id),0)`. A loss reopens the dam with **no head minted**; a success adds `litter` head using the fractional `litterAccumulator` so ewe litters converge on the published curve. This is the same path for assisted and natural pregnancies — the ET `forecastOnly` row is never consumed as a birth authority.
- **Colostrum:** `recordHerdBirth` (livestock-nutrition.ts:441–462) resets/stamps `colostrum.lastBirthYearIndex/lastBirthDay`, `newborns` and `reserveL` within `COLOSTRUM_WINDOW_DAYS = 2` (line 38); `colostrumStatus` (382) keeps the window closed when the birth stamp is ahead of the clock. `giveColostrum` (464+) only feeds within the window.
- **Assisted entry:** timed AI sets `breeding.status:'bred', daysBred:0` (advanced-reproduction.ts:315–322); successful ET does the same plus `embryoDonorGenetics: stamp` (437–446). Both therefore flow into the gestation/birth path above. No separate birth counter is created for assisted conceptions — "exactly once" confirmed.
- **Donor stamp persistence defect:** `embryoDonorGenetics` is written only at `advanced-reproduction.ts:444` and read only at `livestock-cohorts.ts:1433` (`writeHerdCalvingGenetics`), with **no clearing caller** (grep over `src` confirms one write, one read). Every later calving from that recipient inherits the donor's EPDs and false `damId` (ARF-H1). `lat.md/livestock-systems.md#Advanced reproduction` says the calf inherits donor EPDs, but does not describe clearing — the persisted seam makes this apply to *all* subsequent calves.
- **NAV settlement:** `scoring.ts#scoreFarmRun` (672–677) adds `livestockNavValueCents(herd, openingHerd) - herd.valueCents`. `zone-observability.ts#livestockNavValueCents` (321–362) returns raw `herd.valueCents` when no opening herd with that id exists (line 326/334). The opening `scenario.ts#LIVESTOCK` is layer-only, so any breedable herd is purchased and has no opening baseline. `advanceHerdGestation` (328) and `parturitionLivestock` add `head` without `valueCents`; `recordHerdBirth` only touches colostrum. Therefore assisted calf crop does not raise NAV for the persona's core herd (ARF-H2).
- **Ledger:** gestation/birth itself posts no money; there is no sale here. The only assisted-reproduction postings are the booking and transfer fees (stages 2/4), which are balanced.
- **Observation / alert:** `get_herd_status` detail exposes `breeding`/`calvingDue`; herd movement death rows are appended for dystocia losses (livestock-tick.ts:1874+); `get_advanced_reproduction_status` still reports original protocol/transfer records.
- **Exact source symbols:** `livestock-tick.ts#advanceHerdForTick`; `livestock-breeding.ts#advanceHerdGestation`, `#gestationLossProbability`, `#thiConceptionPenalty`, `#BREEDING_WINDOWS`; `livestock-nutrition.ts#recordHerdBirth`, `#COLOSTRUM_WINDOW_DAYS`; `livestock-cohorts.ts:1433#writeHerdCalvingGenetics`; `zone-observability.ts#livestockNavValueCents`; `scoring.ts#scoreFarmRun`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | No birth tool; clock tools advance Night (registered) | Pass (by design) |
| Reachable | Assisted `bred` state feeds the live Night path; no extra opt-in | Pass |
| Executed | `advanceHerdGestation` + `recordHerdBirth` called on Night; exactly one birth authority | Pass |
| Effective | Live births add integer head; colostrum reserve/window stamped; loss path mints no calf | Pass |
| Observable / recoverable | Breeding/calvingDue in detail views; movements for losses | Pass |
| Settled / durable | No money at birth; but **head increase is not book value for purchased herds** | Fail (ARF-H2) |
| Repeatable / economical | Repeat calvings work; **donor stamp corrupts later parentage (ARF-H1)** | Fail (ARF-H1) |
