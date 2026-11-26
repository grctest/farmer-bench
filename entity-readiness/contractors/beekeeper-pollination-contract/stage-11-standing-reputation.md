# Stage 11 — Standing and reputation

**Stage verdict: Partially functional.** Neighbour standing is state-backed and has live callers for spray harm, but the pollination contract itself moves neither neighbour standing nor buyer reputation, and `COUNTERPARTY` has no beekeeper key.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Contract changes neighbour standing (50) | source-verified | Settlement block does not call `adjustNeighbourStanding`; only `recordNeighbourComplaint` on bloom-spray fallout (`bees.ts:1442-1460`, `community.ts:355-369`) | FAIL (no contract-driven move) |
| Contract changes buyer reputation | source-verified | Settlement calls `withDerivedApiaryStanding` (honey buyer band) (`bees.ts:1418-1422`), not `adjustReputation` | FAIL (no reputation move) |
| `COUNTERPARTY` classifies apiary as beekeeper counterparty | source-verified | `COUNTERPARTY` keys `engine/reputation.ts:18-28` have no `beekeeper`; neighbour keys seeded separately as `neighbour:<id>` (`scenario.ts:525-528`) | FAIL (BP-08) |
| Any standing move has a live caller | source-verified | `recordNeighbourComplaint` has live caller in apiary fallout (`bees.ts:1446-1459`); `postCustomWorkStanding` is a different path (`community.ts:337-353`) | PASS (for spray, not contract) |
| Standing/distance discoverable | source-verified | `observe-views.ts:1075-1081` | PASS |

## Full trace

- **Public tool/action + exact schema.** `inspect_contracts`; no standing tool specific to contracts.
- **Registration/availability predicate.** Stage 1.
- **Handler.** `manageApiaryContracts` has no reputation write (`registry-apiary-contracts.ts:185-326`).
- **Engine mutation.** None to `state.neighbours` or `state.reputation` at accept; at settlement only derived buyer standing band and possible spray complaints (`bees.ts:1418-1460`).
- **Scheduler/Night caller.** Apiary system Night path.
- **Persisted state + invariants.** Reputation state `engine/reputation.ts`; neighbour state `engine/state/types.ts`.
- **Observation/alert.** `BEEKEEPER_FALLOUT` notice (`bees.ts:1504-1507`); buyer standing in `ApiaryObservation` (`specialty-contracts.ts:99-128`).
- **Ledger/NAV settlement.** Standing does not enter contract fee; buyer standing affects honey price, not pollination fee (`apiary-quality.ts:813-843`).
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-08 (Medium)** — includes missing beekeeper counterparty/discovery and no contract-driven standing/reputation effect.
