# Stage 5 — Pricing, rate curves and reputation

**Question:** do `contractorRate`/`contractorQuotedRateCents` implement 12,000 × (1 + 1.5·bookedShare²), capped at 2.5× (30,000¢/acre), with a whole-cent quote floor, and does standing change capacity only (never buy capacity or mint cash)?

**Verdict: Partial. The curve, cap and standing factor are implemented exactly as published; the tiling price authority is split against the 95,000¢/acre catalog cost (TDI-H2), and the trust-adjusted capacity used in hints is not capped (TDI-M2).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| `rate = base × (1 + 1.5 × booked²)` | `src/farmbench/engine/commercial-helpers.ts#contractorRate` | source-verified | Pass |
| Rounded up to whole 10¢ | `contractorRate` `Math.ceil(rate/10)*10` | source-verified | Pass |
| Ceiling 2.5× base (= 30,000¢/acre for tiling) | `#CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`; `Math.min(base*ceiling, ...)` | source-verified | Pass |
| `contractorQuotedRateCents` delegates to the curve | `contractor-capacity.ts#contractorQuotedRateCents` | source-verified | Pass |
| Quote is `ceil(rateCents/10)` per acre | curve already returns a multiple of 10; handler `ratePerAcre` is the curve value; `lockedCost = round(ratePerAcre × acres)` | source-verified | Pass |
| Offered rate must be ≥ quote (immediate path) | `hire-contractor.ts` lines 755–771 `VALIDATION_ERROR` with `quotedRatePerAcre` | source-verified | Pass |
| Offered rate must be ≥ quote (booked path) | lines 584–601 for non-tiling services; **for `tiling` the caller rate is silently discarded** (`offeredRate = service === 'tiling' ? undefined : rateRaw`) | source-verified | Partial (inconsistent between paths) |
| Higher offer is ignored, not charged | `ratePerAcre = quotedRatePerAcre`; `ignoredArgs` echo | source-verified | Pass |
| Standing factor `0.8 + score/250` | `contractor-capacity.ts#contractorAllocationFactor`; `#reputationAdjustedContractorCapacityPct` | source-verified | Pass |
| 0/50/100 → 0.8/1.0/1.2 | arithmetic on `contractorAllocationFactor` | source-verified | Pass |
| Standing read from persisted state | `hire-contractor.ts#contractorContext` → `src/farmbench/engine/reputation.ts#getCounterpartyReputation(state,'contractor')` | source-verified | Pass |
| Standing changes capacity, not pool headcount | `contractorAvailableCrewDays` takes `min(reputationAdjusted, physicalFree)` | source-verified | Pass |
| Price cannot buy capacity | `offeredRateCents` is never read by `bookContractor` | source-verified | Pass |
| Overpaying cannot mint cash | no path credits cash from an offer; the charge is `ratePerAcre × acres` | source-verified | Pass |
| The published tiling quote equals the charged rate | `machinery.ts#publishedRatePerAcreCents` returns 95,000 (catalog), handler charges the curve | source-verified | **Fail — TDI-H2** |

## Full trace

1. `contractorWeekQuote(seed,'tiling',week,year)` → pool from `contractorPoolCrewDays`; NPC booked from `contractorBookedShare`; `remainingCapacityPct = 100·(1 − booked/pool)`; `baseRateCents = 12_000`; `quotedRateCents = remaining > 0 ? contractorRate(12_000, remaining) : 0`.
2. `hire-contractor.ts#tilingRatePerAcre` recomputes `remaining = max(1, reputationAdjustedContractorCapacityPct(drawn, score))` and returns `contractorRate(12_000, remaining)`.
3. `bookContractor` accepts only if `crewDays <= contractorAvailableCrewDays`; the returned `rateCents` is the curve at the adjusted remaining.
4. The handler charges `ratePerAcre × field.acres`; a caller offer above the quote is echoed in `ignoredArgs` on the immediate path and ignored on the booked path.
5. Standing: `adjustReputation(+2)` on honour, `−3` on forfeiture; `getCounterpartyReputation` reads the persisted record on the next booking. The trust factor is also applied to the rate through the capacity→rate curve, so a trusted farm pays the *lower* rate for the same week; that is a consequence of applying the factor before pricing, and it is bounded by the physical cap for actual bookings (`contractorAvailableCrewDays`) but not for hints (TDI-M2).

Worked rate values (source arithmetic): remaining 100 % → 12,000; 50 % → 16,500; 25 % → 22,130 (ceil 10); 45 % → 17,450; 1 % → 29,650; 0 % → `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')`, guarded by `max(1, …)` in `tilingRatePerAcre` and by the `remaining > 0` guard in `bookContractor`/`contractorWeekQuote`.

## Stage findings

- **TDI-H2 (High):** the market surfaces quote 95,000¢/acre for tiling while the hire charges the 12,000–30,000¢ curve; the acceptance test pins the charge at 95,000. One authority must win.
- **TDI-M2 (Medium):** trust-adjusted hints are not capped at physical free crew-days.
- Low: the booked path silently ignores a caller rate for tiling while the immediate path validates it.
