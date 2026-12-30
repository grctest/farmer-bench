# 05 — Pricing, rate curves and reputation

## Scope

Verify `contractorRate` / `contractorQuotedRateCents` implement
3500 × (1 + 1.5 × bookedShare²) capped at a 2.5× ceiling (8750¢/acre), that the quoted
per-acre is the rounded ceiling of `rateCents/10`, that the offered rate must be ≥ the
quote, and that `reputationAdjustedContractorCapacityPct` applies 0.8 + score/250 to
capacity (not price) so willingness to pay cannot mint crew or cash.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Base rate 3500¢/acre for `combine_harvest` | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS.combine_harvest = 3500` | PASS |
| Rate = 3500 × (1 + 1.5 × bookedShare²), rounded up to a 10¢ step | source-verified, runtime-probed | `commercial-helpers.ts#contractorRate`: `Math.ceil(rate/10)*10`; probe 3500 @100% = 3500; 50% → 4820 (3500×(1+1.5×0.25)=4812.5→4820); 1% → 8650 | PASS |
| Ceiling is 2.5× (8750¢/acre) | source-verified, runtime-probed | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`; probe `rate_ceiling_8750 = 8750` | PASS |
| Quoted rate is the rounded per-acre value and is the charged rate | source-verified, runtime-probed | `contractorQuotedRateCents` → `contractorRate`; probe `quoted = 5070`; probe quote `quotedRatePerAcre: 3500, ratePerAcre: 3500, lockedCostCents: 140000` (= 3500 × 40) | PASS |
| Offered rate must be ≥ quote and is otherwise ignored | source-verified | `hire-contractor.ts` `VALIDATION_ERROR { quotedRatePerAcre }`; higher offers echoed as `ignoredArgs`; `offeredRateIgnoredCents` in `ContractorBooking` | PASS |
| `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` at 0% remaining | source-verified | `commercial-helpers.ts#contractorRate` guard | PASS |
| Reputation factor is 0.8 + score/250 | source-verified, runtime-probed | `contractor-capacity.ts#contractorAllocationFactor`; probe `reputation_capacity` 40/50/60 for score 0/50/100 on a 50% base | PASS |
| Reputation adjusts capacity only, never price | source-verified | `bookContractor` builds `rateCents` from `quote.remainingCapacityPct` (unadjusted), while capacity uses `contractorAdjustedRemainingPct` | PASS |
| Standing is capped at the physically free crew-days | source-verified | `contractorAvailableCrewDays` = `min(adjusted, physicalFree)`; `reputationAdjustedContractorCapacityPct` clamps to 100 | PASS |
| Both parties' standing resolve from persisted state | source-verified | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` | PASS |
| The `get_contractor_rate` read tool ignores caller prices | source-verified | `markets.ts:388-430` recomputes from state; test artifact `CCH-03` | PASS |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor` (`rateCentsPerAcre`/`rate` offer);
  `get_contractor_rate` (`service`, `weekIndex`); `get_machinery_status`
  (`contractor.quotes[].quotedRateCents`, `quotedRateCentsPerAcre`);
  `get_contractor_market`.
- **Registration and availability predicate**: `hire_contractor` M/A/E; readers `*`.
- **Handler**: `hire-contractor.ts` quote/offer checks; `tools/registry/markets.ts`
  `get_contractor_rate`; `machinery.ts#publishedRatePerAcreCents`.
- **Engine mutation**: none (pure pricing helpers).
- **Scheduler / Night caller**: `coop-system.ts#settleDueContractorBookings` charges the
  locked `amountCents` (the rate locked at booking); no re-price at settlement.
- **Persisted state and invariants**: `contractorSpec.ratePerAcreCents`,
  `scheduled.amountCents`; `state.reputation.counterparties['contractor'].score`.
- **Observation / alert**: `contractor.quotes.combineHarvest.weeks[].quotedRateCents`;
  `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor`.
- **Ledger / NAV settlement**: `contractor_expense` debit for `ratePerAcre × acres`.
- **Source symbols**: `commercial-helpers.ts#contractorRate`,
  `#CONTRACTOR_RATE_CEILING_MULTIPLE`; `contractor-capacity.ts#contractorQuotedRateCents`,
  `#contractorAllocationFactor`, `#reputationAdjustedContractorCapacityPct`,
  `#contractorAdjustedRemainingPct`, `#contractorAvailableCrewDays`,
  `#contractorBaseRateCents`, `#contractorWeekQuote`.

## Stage verdict

**Fully functional (source-verified, partially runtime-probed).** The base rate, quadratic
curve, 2.5× ceiling, quote floor and capacity-only reputation factor all behave as
documented, and no caller-supplied price can change capacity or the charged rate.

## Findings

None. (The `rateCentsPerAcre` doc wording "ceil(rateCents/10)" in the prompt is implemented
as `Math.ceil(rate/10)*10` in `contractorRate` — same 10¢ rounding step.)
