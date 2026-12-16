# Stage 5 - Herd accounts (reserves, shares, tick)

Verdict: **Not functional** - the reserve credit does not reconcile with intake. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_herd_status`, `manage_livestock reserves/feed`, `get_intercrop_status` registered. |
| Reachable | pass | Requires a herd and a grazeable companion. |
| Executed | pass | `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` splits reserves across herds in `advanceHerdForTick`; `#reserveCoverageDays` projects cover; `#hungerTierForShare` classifies.
| Effective | **fail** | Grazing credits feed and manure without a matching intake debit or field-to-herd transfer record (stage 3). The field got manure N through `applyNutrients` *and* the herd got the same manure mass, so the same nutrients are counted twice. `manureHandlingEconomics` has no live caller, so no settlement corrects it.
| Observable / recoverable | pass | Coverage days and reserve tiers are published.
| Settled / durable | **fail** | The inflated reserve value persists and feeds NAV.
| Repeatable / economical | **fail** | Repeated bouts compound the mint.

## Trace

- Engine: `allocateSequentialShares`, `reserveCoverageDays`, `advanceHerdForTick`, `hungerTierForShare`, `dailyMortality`, `conditionDrift`.
- Persisted state: `feedReserveKg`, `feedReserveValueCents`, `manureKg`.
- Ledger/NAV: `computeNav` values reserves.
- Exact symbols as above.

## Notes

Same root cause as F-60-01; recorded once there and cross-referenced here.
