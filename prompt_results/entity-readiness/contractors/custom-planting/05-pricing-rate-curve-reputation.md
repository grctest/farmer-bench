# Stage 5 — Pricing, rate curves and reputation

Evidence class for this stage: **source-verified** only.

## Verdict

**Fully functional** (source-verified). The curve, ceiling, offer-floor rule and the reputation-adjusted capacity factor all match the published intent, and price cannot buy capacity or move standing.

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Rate curve `base × (1 + 1.5 × bookedShare²)` | `contractorRate` computes `booked = 1 - remainingCapacityPct/100`, `rate = base * (1 + 1.5 * booked**2)` (`commercial-helpers.ts:16-29`) | source-verified |
| Ceiling 2.5× (8,000¢/acre for plant) | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (`commercial-helpers.ts:13`), re-exported by `contractor-capacity.ts:16`; `Math.min(base*2.5, ...)` (`:25-28`). 3200 × 2.5 = 8000 | source-verified |
| Quote rounding | the curve uses `Math.ceil(rate/10)*10` — ceiled to whole dimes, and this rounded rate is the published and charged `quotedRateCents`/`ratePerAcre` (`commercial-helpers.ts:27`; `contractorWeekQuote` `:342-375`) | source-verified |
| `contractorQuotedRateCents` wraps the curve | `contractor-capacity.ts:233-238` | source-verified |
| Offered rate ≥ quote | both immediate (`hire-contractor.ts:876-890`) and future (`:670-690`) paths reject a below-quote/integer violation with `VALIDATION_ERROR` and echo an over-market offer in `ignoredArgs`; the locked charge always uses the published quote | source-verified |
| Overpaying cannot mint cash | charged `ratePerAcre = quotedRatePerAcre` (`:690`, `:864-866`), `lockedCostCents = Math.round(ratePerAcre * acres)`; no ledger credit from the caller's number | source-verified |
| Price cannot buy capacity | capacity comes only from `contractorPoolCrewDays` × seeded booked share × `contractorAvailableCrewDays`; `offeredRateCents` is never an argument to the capacity function (`contractor-capacity.ts:504-517`, `:382-466`) | source-verified |
| Reputation factor `0.8 + score/250` | `contractorAllocationFactor = 0.8 + clamp(score,0,100)/250` → 0.8 / 1.0 / 1.2 (`contractor-capacity.ts:561-566`) | source-verified |
| Factor applies to capacity only | `reputationAdjustedContractorCapacityPct` scales `remainingCapacityPct`, clamped 0..100 (`:574-586`); `contractorAvailableCrewDays` caps at the physically free crew-days (`:504-517`); the **rate** reads the un-adjusted market quote (`bookContractor` line 426-432 comment + code; `contractorWeekQuote`) | source-verified |
| Standing read from persisted state | `contractorContext` uses `getCounterpartyReputation(state, 'contractor').score` (`hire-contractor.ts:168-190`) | source-verified |
| Shared competitor share applied | `npcContractorSharePct(state.competitors, state.contractorCapacityPct)` folded into `contractorAdjustedRemainingPct` (`contractor-capacity.ts:494-498`) | source-verified |
| Quote source | `get_machinery_status`, `get_contractor_market`, `get_shared_market` and observation all derive from `contractorWeekQuote` + `contractorAdjustedRemainingPct` | source-verified |

## Trace

- Public tool: `get_contractor_market` / `get_machinery_status` (quotes), `hire_contractor` (quote floor + charge).
- Engine helpers: `contractorRate` (`commercial-helpers.ts:16`), `contractorQuotedRateCents` (`contractor-capacity.ts:233`), `bookContractor` (`:382`), `reputationAdjustedContractorCapacityPct` (`:574`).
- Ledger: `postLedgerEntry` debits `contractor_expense` and credits `cash` for `ratePerAcre × acres` (`hire-contractor.ts:1432-1450`; `coop-system.ts:1544-1562`).
- Observation: `contractorScore`, `contractorBand`, `contractorAllocationFactor`, quote rows (`observe-views.ts:8106-8109`, `8434+`).

## Residual note

- The prompt phrases the quote as `ceil(rateCents/10)` per acre; the actual unit published and charged is cents per acre rounded up to a whole dime. This is consistent with `lat.md/tests/unit-root.md:77` ("quotes and rates are ceiled to whole dimes"), so it is recorded as a convention, not a defect.
- No a-priori path in the tool layer calls `contractorRate(..., 0)`; the zero-capacity cliff returns a code (`CONTRACTOR_UNAVAILABLE`), not a throw (stage 7).
