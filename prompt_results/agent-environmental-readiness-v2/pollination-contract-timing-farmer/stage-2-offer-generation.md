# Stage 2 - Offer generation

**Agent goal:** offers are generated with real timing, from a real window.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=offers` (`fieldId`/`cropId` optional) |
| Registration / availability | `src/farmbench/tools/livestock/apiary.ts:20` |
| Handler | `pollinationOffers` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:69`) |
| Engine mutation | none |
| Scheduler / Night caller | none |
| Persisted state / invariants | reads fields, stands, contracts, apiary |
| Observation / alert | offer id, window, fee, `maxHives`, risk label |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/tools/livestock/registry-apiary-contracts.ts:89` |
| Evidence class | source-verified |

## Trace

For each field stand with positive pollination sensitivity, the code computes today's daily GDD
from seeded weather (`gddForDay`), then projects the window as the days to reach 50% and 70% of
`gddTarget` from `gddAccrued`
(`src/farmbench/tools/livestock/registry-apiary-contracts.ts:95`). `requiredHives =
ceil(acres * requiredHivesPerAcre(cropId))`. If no bloom stands exist it falls back to the catalog
nectar-season window (`:204`).

The projection uses a single day's daily GDD held constant across the window rather than an
integrated forecast, so a heat spike or cold snap shifts the true flowering day and the offer
window can be wrong (F38-4). Offer ids embed the projected `startDay`/`endDay`, so they change as
the projection moves (F38-3).

## Stage gates

- Exposed: yes.
- Reachable: yes when a colony exists.
- Executed: yes (pure function).
- Effective: yes, derived from real stand GDD.
- Observable/recoverable: windows and risk visible; stale ids are recoverable via `STALE_OFFER`.
- Settled/durable: n/a.
- Repeatable/economical: free.

**Verdict: functional**, with a projection-accuracy gap.
