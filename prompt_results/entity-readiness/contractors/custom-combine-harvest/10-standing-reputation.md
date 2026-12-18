# Stage 10 - Standing and reputation consequences

**Gate (Effective):** the counterparty score updates from honouring (+2) and cancellation (-3); `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking; a blacklisted (0) or trusted (100) standing has the documented 0.8-1.2 capacity effect; the score is persisted and surfaced in observation/status.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| +2 on honour | Immediate (`hire-contractor.ts:1262-1276`); booked settlement (`coop-system.ts:1427-1454`, reason `'contractor booking honoured'`) | source-verified |
| -3 on cancel/forfeit | `settleBookingForfeiture` (`coop-system.ts:785-815`) | source-verified |
| Score bounded and persisted | `adjustReputation` clamps 0..100 and writes `reputation.counterparties[contractor]` (`src/farmbench/engine/reputation.ts:196-245`); `REPUTATION_MIN_SCORE = 0`, `MAX = 100` | source-verified |
| Next booking reads the updated score | `contractorContext` -> `getCounterpartyReputation(state,'contractor').score` (`hire-contractor.ts:144-153`) | source-verified |
| 0 / 50 / 100 factor | `contractorAllocationFactor` = 0.8 / 1.0 / 1.2 (`contractor-capacity.ts:522-527`); applied by `reputationAdjustedContractorCapacityPct` (`:535-547`) | source-verified |
| Cap at physical pool | `contractorAvailableCrewDays` takes the minimum with the physical free percentage (`contractor-capacity.ts:464-477`) | source-verified |
| Bands surfaced | `reputationBand` (`reputation.ts:90-98`; trusted at `REPUTATION_TRUSTED_MIN_SCORE = 85`); observation `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`observe-views.ts:5809-5811`); `get_contractor_market` publishes `contractorScore` (`machinery.ts:1980-1983`) | source-verified |
| Persisted across tick/year | The reputation record lives in farm state and is validated by the invariant hub | source-verified |
| **Standing also moves the price** | The factor is applied to remaining capacity before `contractorQuotedRateCents` (`contractor-capacity.ts:389-405`), so a trusted farm pays less per acre for the same physical scarcity | source-verified |
| Readout that ignores standing | `crewPoolStatus` publishes the seeded quote only (`workforce.ts:1241-1283`) | source-verified |
| Readout that mixes standing into booked share | `contractorMarketView` derives `bookedCrewDays` by inverting the standing-adjusted remaining percentage (`machinery.ts:472-488`) | source-verified |

## Trace

- **Tool/schema:** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_machinery_status`.
- **Registration/availability predicate:** as stage 1.
- **Handler:** `adjustReputation` call sites; `contractorContext`.
- **Engine mutation:** `reputation.counterparties.contractor`.
- **Scheduler/Night caller:** settlement applies the +2; forfeiture applies the -3.
- **Persisted state/invariants:** reputation record; bounded score.
- **Observation:** `contractor.contractorScore/contractorBand/contractorAllocationFactor`, top-level `reputation[]` rows (`observe-views.ts:5411-5426`).
- **Ledger/NAV settlement:** no direct cash; indirect through the rate.
- **Exact source symbols:** `COUNTERPARTY.contractor`, `adjustReputation`, `getCounterpartyReputation`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `REPUTATION_TRUSTED_MIN_SCORE`.
- **Evidence class:** source-verified.

## Assessment

Partial. The +2/-3 protocol, the 0.8-1.2 band, the physical cap and the observation surface are all present and state-derived. The contract breach is that the same factor also discounts (or premiums) the per-acre price, so standing is not a pure allocation signal (CCH-H5). Two readouts tell different stories about standing: `crewPoolStatus` ignores it entirely (CCH-M9), and the machinery market's `bookedCrewDays` folds it into a booked figure it does not own (CCH-M4).
