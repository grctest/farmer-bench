# Stage 11 — Standing and reputation

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Contract can move neighbour standing | Pass | Delivered contracts call `postCustomWorkStanding(... COUNTERPARTY.beekeeper ...)`, +2 each capped at 5 (`bees.py` equivalent `bees.ts:1787-1795`). |
| Counterparty classification | Pass | `COUNTERPARTY.beekeeper` (`reputation.ts:35`). |
| Not cosmetic | Pass | Standing is posted into neighbour state and persisted (`1786-1811`). |
| Negative path | Pass | Bloom-spray fallout records complaints (`1798-1811`) and a `BEEKEEPER_FALLOUT` notice (`1846-1861`). |
| Buyer reputation | Not moved | Only neighbour standing changes; no buyer-channel reputation mutation. |

## Trace

- **Tool / schema:** no direct tool; engine settlement.
- **Handler:** apiary Night system.
- **Engine mutation:** `postCustomWorkStanding`, `recordNeighbourComplaint`.
- **Scheduler / Night:** at `endDay` Night.
- **Persisted state / invariants:** `neighbours` standing; trusted band via
  `REPUTATION_TRUSTED_MIN_SCORE` (`reputation.ts`).
- **Observation / alert:** `BEEKEEPER_FALLOUT`; neighbour views
  (`observe-views.ts:602,2723`).
- **Ledger / NAV:** standing only.
- **Source symbols:** `postCustomWorkStanding`, `COUNTERPARTY`, `beekeeperFallout`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

Both directions have live callers. No cosmetic-only standing field found.
