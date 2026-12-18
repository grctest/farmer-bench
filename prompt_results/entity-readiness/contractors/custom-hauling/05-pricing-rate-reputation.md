# Stage 5 — Pricing, rate curves and reputation

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, contractor standing 50) · horizon 365 days / 1,460 ticks. Runtime not re-probed; arithmetic below is source-derived.

**Stage verdict: Partially functional.** The rate curve, ceiling and quote floor are correct; standing is applied to price as well as capacity, contrary to the documented "capacity only" contract.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 5.1 | `contractorRate` is `base × (1 + 1.5 × booked²)` capped at 2.5× base | source-verified | `src/farmbench/engine/commercial-helpers.ts#contractorRate` (16–29) |
| 5.2 | The hauling base is 700c/acre, ceiling 1,750c/acre | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS.hauling` (80–90) + `#CONTRACTOR_RATE_CEILING_MULTIPLE` (re-export 12, definition `commercial-helpers.ts:13`) |
| 5.3 | The quote is ceiled to whole dimes | source-verified | `contractorRate` `Math.ceil(rate / 10) * 10` (27) |
| 5.4 | An offered rate must be a whole cent at or above the quote | source-verified | `hire-contractor.ts` (586–601, 755–771) |
| 5.5 | `reputationAdjustedContractorCapacityPct` applies `0.8 + score/250` (0→0.8, 50→1.0, 100→1.2), rounded to 2dp, clamped 0..100 | source-verified | `contractor-capacity.ts#contractorAllocationFactor` (522–527), `#reputationAdjustedContractorCapacityPct` (535–547) |
| 5.6 | Standing is read from persisted state | source-verified | `hire-contractor.ts#contractorContext` (144–153) → `getCounterpartyReputation(state,'contractor')`; `src/farmbench/engine/reputation.ts` (135–147) |
| 5.7 | The standing factor is applied to **capacity only** | source-verified | **Fail**: `bookContractor` computes `remainingCapacityPct = contractorAdjustedRemainingPct(...)` and then prices with it (`contractor-capacity.ts:390-405`), so the 0.8–1.2 factor flows into `contractorRate`; the same happens in `machinery.ts#contractorMarketView` (463–471), `foundation.ts` (950–961), `advanced-systems.ts` (3049–3066) (HL-M1) |
| 5.8 | An agent cannot reduce freight by overpaying for a recorded-only service | source-verified | A higher offer is ignored (4.5). No freight input exists on the hire path at all; freight is charged by `haul_load` (`logistics.ts:1088-1101, 1230-1246`) |
| 5.9 | An agent cannot mint cash by overpaying | source-verified | The hire only debits `contractor_expense`/credits `cash` (`hire-contractor.ts:1211-1223`; `coop-system.ts:1414-1426`) |
| 5.10 | Published quote and charged rate agree at neutral standing | source-verified | Both derive from the same `contractorAdjustedRemainingPct` and `contractorQuotedRateCents` for the same week/context; at score 50 the factor is exactly 1 |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor` (`rateCentsPerAcre`, `rate`), `get_contractor_market`, `get_machinery_status`, `get_shared_market`. |
| Registration and availability predicate | As stage 1. |
| Handler | `hireContractorToolEntry`; `contractorMarketView`; `sharedMarketReport`. |
| Engine mutation | `bookContractor` → `contractorWeekQuote` → `contractorQuotedRateCents` → `contractorRate`. |
| Scheduler/Night caller | Locked rate is consumed at settlement (`coop-system.ts:1414-1426`); no re-quote at Night. |
| Persisted state and invariants | `ratePerAcreCents` and `amountCents` on the booking; standing on `state.reputation.counterparties.contractor`. |
| Observation/alert | `contractorScore`, `contractorBand`, `contractorAllocationFactor`, per-week `quotedRateCents`, `index`. |
| Ledger/NAV settlement | `contractor_expense` debit at `ratePerAcre × acres`. |
| Exact source symbols | `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `reputationAdjustedContractorCapacityPct`, `contractorAllocationFactor`, `contractorAdjustedRemainingPct`, `contractorQuotedRateCents`, `contractorContext`. |
| Evidence class | source-verified arithmetic. |

## Detail

The curve itself is exactly as specified: at 100% remaining the rate is 700; at 50% it is `700 × (1 + 1.5 × 0.25) = 962.5` → 970; at 20% it is `700 × (1 + 1.5 × 0.64) = 1372` → 1380; the cap 1,750 applies at booked share ≥ ~0.998.

The defect is the *input* to the curve. `bookContractor` prices with the standing-adjusted remaining percentage. Source-derived arithmetic:

| Booked share (physical) | Remaining | Rate at standing 0 | Rate at standing 50 | Rate at standing 100 |
|---|---|---|---|---|
| 50% | 50 | adjusted 40% → booked 60% → **1,080** | **970** | adjusted 60% → booked 40% → **870** |
| 80% | 20 | adjusted 16% → booked 84% → **1,450** | **1,380** | adjusted 24% → booked 76% → **1,310** |

So a trusted farm pays up to ~11% less than neutral and a blacklisted farm ~11% more, in addition to receiving 0.8–1.2× bookable capacity. The design docs (`lat.md/machinery-labor.md:87`) call standing "only a priority signal" and the prompt's stage 5 says "capacity only"; the implementation makes it a price signal too. The effect is bounded (±20% capacity, roughly ±11% rate) and not a mint, but it means the quote is not a pure function of regional scarcity.

## Findings raised

- HL-M1 (Medium) — standing leaks into the charged rate instead of capacity only.
- HL-M8 (Medium) — `bookedCrewDays` is re-derived from the adjusted percentage and `index` is adjusted on one surface but raw on others.
