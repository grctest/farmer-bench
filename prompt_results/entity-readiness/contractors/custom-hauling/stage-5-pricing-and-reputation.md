# Stage 5 — Pricing, rate curves and reputation

**Stage verdict: Partially functional.** The curve `700 × (1 + 1.5 × booked²)` capped at `2.5×` and the `0.8 + score/250` reputation factor are implemented as specified. However, the published quote divides cents-per-acre by 10 and the default locked cost is computed from that dime value, so an agent that accepts the quote pays 10× less than the curve (CH-02); the ceiling constant is also duplicated as a literal (CH-09). Evidence labels: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| `contractorRate` = 700 × (1 + 1.5 × booked²), cap 1750 | Effective | `commercial-helpers.ts#contractorRate` :8–18 (`baseCents*(1+1.5*booked**2)` :16, `min(baseCents*2.5, round(rate))` :17); `BASE_RATE_CENTS.hauling` :29 | source-verified | Pass |
| `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` is the value actually used | Effective | constant defined `contractor-capacity.ts:68` but `contractorRate` hardcodes `2.5` `commercial-helpers.ts:17`; no import of the constant | source-verified | **Fail (CH-09)** |
| `contractorQuotedRateCents` routes to the curve | Effective | `contractor-capacity.ts#contractorQuotedRateCents` :153–158 → `contractorRate`; used `contractorWeekQuote` :250–253 | source-verified | Pass |
| Quote floor `ceil(rateCents/10)` per acre and offered rate ≥ quote | Effective | `machinery.ts:1111`, `:1115–1129`, `:1212`; default `ratePerAcre` :1114, :1212 | source-verified | Partial (CH-02) |
| `lockedCostCents = ratePerAcre × acres`, debited once | Settled | `machinery.ts:1130`, `:1213`; ledger :1317–1329 / `coop-system.ts:480–492`. Units: `ratePerAcre` defaults to a dime value, so default cost is 1/10 of the cents/acre curve | source-verified | **Fail (CH-02)** |
| `reputationAdjustedContractorCapacityPct` = 0.8 + score/250 on capacity only | Effective | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` :385–400 (factor :395, clamp 0..100 :396–399); applied via `#contractorAdjustedRemainingPct` :327–340, not to price | source-verified | Pass |
| 0 / 50 / 100 standing → 0.8 / 1.0 / 1.2 | Effective | derived from factor :395 with clamped score :392–394 | source-verified | Pass |
| Standing read from persisted state | Effective | `machinery.ts#contractorContext` :121–130 → `getCounterpartyReputation(state,'contractor').score`; `reputation.ts#adjustReputation` persists :119–151 | source-verified | Pass |
| Agent cannot reduce freight or mint cash by overpaying | Effective | `machinery.ts:1115–1129` rejects below-quote; over-quote raises cash debit (`lockedCostCents` :1130), never lowers it; no callers credit cash on a hire | source-verified | Pass (except CH-02 undercharge) |
| Dead penalty field uses `rateCents × crewDays × 0.25` | Localized | `contractor-capacity.ts#bookContractor` :296 calls `cancellationPenaltyCents(rateCents, crewDays)` :343–354; handler instead uses `cancellationPenaltyFromCostCents(lockedCostCents)` :1188 | source-verified | Fail (CH-11) |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `get_machinery_status` :184–190 publishes `quotedRateCents` per week :224–227; `get_contractor_market` :845–850 publishes raw `quotes`; `hire_contractor` :888–893 with `rateCentsPerAcre`/`rate` in schema |
| Registration / availability predicate | `machinery.ts:180, 842, 885`; `registry.ts:380–429, 498–517`; external-labour gate `dispatcher.ts:966–979` |
| Handler | `machinery.ts:190–303`, `:851–882`, `:894–1424`; rate floor and cost :1111–1130 / :1212–1213 |
| Engine mutation | `bookContractor` locks `rateCents`, `quotedRateCents`, `cancellationPenaltyCents` :288–299; handler persists `amountCents` :1154 |
| Scheduler/Night caller | `labor-system.ts:606–611` → `coop-system.ts:480–492` posts the locked cost |
| Persisted state + invariants | locked cost in `scheduled.amountCents` :1154; standing in `state.reputation`; ledger-cash equality `invariants.ts:699–700`; integer-cent amounts `ledger.ts#validateEntries` :389–404 |
| Observation / alert | `get_machinery_status` adjusted quote :224–227; `get_contractor_market` raw quote :857–869; `get_competitors` `contractorCapacity` `advanced-systems.ts:1805–1807`; `buildObservation` reputation list `observe-views.ts:2360–2369` |
| Ledger / NAV settlement | `postLedgerEntry` `contractor_expense`/`cash` `machinery.ts:1317–1329` and `coop-system.ts:480–492`; NAV cash `scoring.ts:508` |
| Evidence class | source-verified |

**Conclusion.** The published curve and reputation factor are correct in isolation; the unit conversion between `rateCents` (cents/acre) and `ratePerAcre` (default quote) breaks economic fidelity. See CH-02, CH-09, CH-11.
