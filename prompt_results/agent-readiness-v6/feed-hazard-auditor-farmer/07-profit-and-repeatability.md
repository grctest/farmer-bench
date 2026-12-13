# Stage 7 - Profit and repeatability

Goal: complete safe replacement and a second feeding cycle within 365 days; verify avoided health/mortality losses and disposal/mitigation costs reach cash or NAV; separate technical support from economic viability.

Runtime: no fixed-seed 365-day run was authorized (operator rules forbid probes without authorization), so economic viability is **not established**. All rows are **source-verified**.

## Trace

| Element | Exact source | Source-verified detail |
| --- | --- | --- |
| Safe replacement | `registry-livestock.ts#feedLivestock` | Feed a different, clean kg lot; rebinds `feedLot` and `feedQuality`. The prior lot remains in inventory for hold/dry/dispose. |
| Second cycle | same | No once-per-year or per-lot lock on feeding; a lot exhausted to zero quantity is removed from inventory (the handler writes the debited inventory), so a second lot can be fed the same day. |
| Avoided loss reaches NAV | `scoring.ts#computeNav` | Herd `valueCents` and `feedReserveValueCents` are priced in the livestock bucket; mortality write-offs reduce them. Avoiding a hazard therefore preserves NAV.
| Mitigation cost reaches cash | `postLedgerEntry` callers | Dryer fuel (`dryerBatchFuelGallons`), aeration fan cost (`AERATION_FAN_COST_CENTS_PER_HOUR` x hours in `aerateGrainLot`), pest bait (`STORAGE_PEST_BAIT_COST_CENTS` 4,000), copper vet cost (`COPPER_POISONING_VET_BASE_CENTS` + per head), disposal (ledger, no cash), bin prep multiplier. |
| Avoided loss vs cost | Arithmetic only | For a contaminated lot, the value written to the herd is `rawValue x hazard.valueFactor` (0.4 moldy, 0.5 copper) versus full book value debited from the lot, so feeding a hazard destroys value even when allowed; mitigation pays when the saved fraction exceeds the mitigation price. No seed run was made to measure which branch is profitable. |

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | - | All tools registered. |
| Reachable | Pass | source-verified | - | - |
| Executed | Pass | source-verified | - | - |
| Effective | Partial | source-verified | `feedLivestock`, `aerateGrainLot` | Real state and cash effects; the `mix_tmr` bypass (FH-3) weakens the screening edge. |
| Observable | Partial | source-verified | `get_observation` | No consolidated hazard alert (F4). |
| Settled | Pass | source-verified | `postLedgerEntry`, `computeNav` | Costs and value both priced.
| Repeatable | Pass | source-verified | - | Second feed allowed; storage mitigation re-callable (bounded by airflow hours cap).
| Economical | Not verifiable | - | - | No fixed-seed 365-day probe; persona profitability neither shown nor refuted.

## Technical support vs economic viability

- Technical support: **partial** - the loop exists but with the schema, notice, mixer and exposure defects above.
- Economic viability: **unknown**. Source-only arithmetic shows a cautious agent can always choose a clean lot (the refusal is non-destructive and the safe replacement path is free), so the persona is not structurally forced into losses; whether screening earns enough to beat its own overhead (bin prep, aeration, bait, vet) across a season is a runtime question this audit may not answer.
